import { DEFAULT_UPLOAD_CONFIG, durationParts, mergeUploadSelection } from './aiTrainingUtils';

const MB = 1024 * 1024;
const file = (name, size = 1024) => ({ name, size });

describe('mergeUploadSelection', () => {
  it('accepts supported files up to the limits', () => {
    const { files, errors } = mergeUploadSelection([], [file('a.pdf'), file('b.xlsx'), file('c.csv')]);
    expect(files.map((f) => f.name)).toEqual(['a.pdf', 'b.xlsx', 'c.csv']);
    expect(errors).toEqual([]);
  });

  it('reports every rejected file with a reason', () => {
    const current = [file('a.pdf', 10 * MB)];
    const { files, errors } = mergeUploadSelection(current, [
      file('A.PDF'),
      file('tool.exe'),
      file('empty.txt', 0),
      file('big.pdf', 6 * MB),
    ]);
    expect(files).toHaveLength(1);
    expect(errors.map((e) => e.code)).toEqual(['duplicate', 'type', 'empty', 'totalSize']);
  });

  it('stops at the maximum number of files', () => {
    const picks = ['1', '2', '3', '4', '5', '6'].map((n) => file(`${n}.txt`));
    const { files, errors } = mergeUploadSelection([], picks, DEFAULT_UPLOAD_CONFIG);
    expect(files).toHaveLength(5);
    expect(errors).toEqual([{ code: 'count', name: '6.txt' }]);
  });
});

describe('durationParts', () => {
  it('rounds estimates up to friendly units', () => {
    expect(durationParts(12)).toEqual({ unit: 'seconds', value: 15 });
    expect(durationParts(61)).toEqual({ unit: 'minutes', value: 2 });
    expect(durationParts(3900)).toEqual({ unit: 'hours', value: 1, minutes: 5 });
  });
});
