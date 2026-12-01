import { useIntl } from '@edx/frontend-platform/i18n';
import { useQuery } from '@tanstack/react-query';
import { fetchUploadConfig } from '../../api/aiTraining/aiTrainingApi';
import { DEFAULT_UPLOAD_CONFIG } from '../../api/aiTraining/aiTrainingUtils';

/**
 * Upload limits (max files, total size, formats) and shared-link crawl rules.
 * Fetched once per session; falls back to the defaults so the page never blocks on it.
 */
const useUploadConfig = ({ enabled = true } = {}) => {
  const { formatMessage } = useIntl();
  const query = useQuery({
    queryKey: ['aiTraining', 'uploadConfig'],
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const result = await fetchUploadConfig({ formatMessage });
      if (!result.ok) {
        throw new Error(result.message);
      }
      return result.data;
    },
  });
  return { config: query.data ?? DEFAULT_UPLOAD_CONFIG, isLoading: query.isLoading };
};

export default useUploadConfig;
