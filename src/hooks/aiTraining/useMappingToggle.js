import { useIntl } from '@edx/frontend-platform/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { updateMappings } from '../../api/aiTraining/aiTrainingApi';

const SAVE_DELAY_MS = 350;

/** Stable key of a mapping option: catalog id when present, else its value/label. */
export const mappingOptionKey = (option) => {
  if (option && typeof option === 'object') {
    if (option.id != null && option.id !== '') { return `id:${option.id}`; }
    return `v:${option.value ?? option.label ?? ''}`;
  }
  return `v:${option ?? ''}`;
};

const submitValue = (option) => (
  option && typeof option === 'object' && option.id != null && option.id !== '' ? option.id : (option?.value ?? option)
);

/**
 * Instant competency/activity checkboxes on the review screen.
 *
 * A click updates the cached review page immediately; the full selection of that training is saved
 * shortly after the last click (one request for a burst of clicks), saves for one training never
 * overlap, and the server's answer is applied only if nothing changed meanwhile. On failure the page
 * is reloaded from the server so it never shows a selection that was not saved.
 */
const useMappingToggle = ({ jobId, onError }) => {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const state = useRef(new Map()); // trainingId -> { version, saved, timer, chain }
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => () => {
    state.current.forEach((entry) => clearTimeout(entry.timer));
  }, []);

  const queryKey = ['aiTraining', 'extracted', jobId];

  const patchCachedTraining = useCallback((trainingId, update) => {
    queryClient.setQueriesData({ queryKey }, (data) => {
      if (!data || !Array.isArray(data.items)) { return data; }
      return {
        ...data,
        items: data.items.map((item) => (String(item.id) === String(trainingId) ? update(item) : item)),
      };
    });
  }, [queryClient, jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const cachedTraining = useCallback((trainingId) => {
    const pages = queryClient.getQueriesData({ queryKey });
    for (let i = 0; i < pages.length; i += 1) {
      const found = (pages[i][1]?.items || []).find((item) => String(item.id) === String(trainingId));
      if (found) { return found; }
    }
    return null;
  }, [queryClient, jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback((trainingId) => {
    const entry = state.current.get(trainingId);
    const { version } = entry;
    const kinds = [...entry.kinds];
    entry.kinds.clear();
    entry.chain = entry.chain.then(async () => {
      const latest = cachedTraining(trainingId);
      if (!latest || kinds.length === 0) { return; }
      const payload = {};
      kinds.forEach((kind) => { payload[kind] = (latest[kind] || []).map(submitValue); });
      const result = await updateMappings({
        formatMessage, jobId, trainingId, payload,
      });
      if (!result.ok) { throw new Error(result.message); }
      if (state.current.get(trainingId)?.version === version && result.data) {
        // Nothing clicked since this save started: take the server's view (scores, edited badge...).
        patchCachedTraining(trainingId, (item) => ({ ...item, ...result.data, id: item.id }));
      }
      queryClient.invalidateQueries({ queryKey: ['aiTraining', 'history', jobId] });
    }).catch((err) => {
      queryClient.invalidateQueries({ queryKey });
      if (typeof onErrorRef.current === 'function') { onErrorRef.current(err); }
    });
  }, [cachedTraining, formatMessage, jobId, patchCachedTraining, queryClient]); // eslint-disable-line react-hooks/exhaustive-deps, max-len

  /** Flip one option on a training; ``kind`` is 'competencies' or 'activities'. */
  const toggleMapping = useCallback((training, kind, option) => {
    const trainingId = training.id;
    const key = mappingOptionKey(option);
    patchCachedTraining(trainingId, (item) => {
      const current = item[kind] || [];
      const isOn = current.some((selected) => mappingOptionKey(selected) === key);
      return {
        ...item,
        [kind]: isOn ? current.filter((selected) => mappingOptionKey(selected) !== key) : [...current, option],
      };
    });
    const entry = state.current.get(trainingId) || {
      version: 0, chain: Promise.resolve(), timer: null, kinds: new Set(),
    };
    entry.version += 1;
    entry.kinds.add(kind);
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => save(trainingId), SAVE_DELAY_MS);
    state.current.set(trainingId, entry);
  }, [patchCachedTraining, save]);

  return { toggleMapping };
};

export default useMappingToggle;
