import { durationParts } from '../../api/aiTraining/aiTrainingUtils';
import messages from './messages';

/** Seconds -> "45 seconds" / "4 minutes" / "1 h 20 min" (rounded up; for estimates). */
const formatDuration = (formatMessage, seconds) => {
  const parts = durationParts(seconds);
  if (parts.unit === 'seconds') {
    return formatMessage(messages.durationSeconds, { count: parts.value });
  }
  if (parts.unit === 'minutes') {
    return formatMessage(messages.durationMinutes, { count: parts.value });
  }
  return parts.minutes
    ? formatMessage(messages.durationHoursMinutes, { hours: parts.value, minutes: parts.minutes })
    : formatMessage(messages.durationHours, { count: parts.value });
};

export default formatDuration;
