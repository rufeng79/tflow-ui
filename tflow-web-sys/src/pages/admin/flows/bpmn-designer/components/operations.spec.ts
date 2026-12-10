import { describe, expect, it } from 'vitest';
import { readOperationCodes, readOperationDefinitions } from './operations';

type Props = Record<string, any>;

/** businessObject 上的 get(key) 读取器 */
const reader =
  (record: Props) =>
  (key: string): any =>
    record[key];

/** 一条已有的 flowable:Operation 定义 */
const operationElement = (props: Props) => ({
  $type: 'flowable:Operation',
  get: reader(props),
});

describe('readOperationDefinitions', () => {
  it('没有 extensionElements 时返回空数组', () => {
    expect(readOperationDefinitions({})).toEqual([]);
  });

  it('只读 flowable:Operation，忽略其它扩展元素', () => {
    const definitions = readOperationDefinitions({
      extensionElements: {
        values: [
          { $type: 'flowable:CandidateGroupType' },
          operationElement({
            code: 'pass',
            name: '通过',
            buttonType: 'primary',
          }),
        ],
      },
    });
    expect(definitions).toEqual([
      { code: 'pass', name: '通过', buttonType: 'primary', icon: undefined },
    ]);
  });
});

describe('readOperationCodes', () => {
  it('读取逗号分隔的编码并去掉空项', () => {
    const businessObject = {
      get: reader({ 'flowable:operations': 'pass, cc,,' }),
    };
    expect(readOperationCodes(businessObject)).toEqual(['pass', 'cc']);
  });

  it('节点没配审核按钮时返回空数组（设计器不再补通用按钮）', () => {
    expect(readOperationCodes({ get: reader({}) })).toEqual([]);
  });
});
