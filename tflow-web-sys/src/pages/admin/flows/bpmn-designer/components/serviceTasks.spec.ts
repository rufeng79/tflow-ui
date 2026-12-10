import { describe, expect, it } from 'vitest';
import {
  buildServiceTaskExpression,
  findServiceTaskType,
  parseServiceTaskExpression,
  SERVICE_TASK_TYPES,
  type ServiceTaskType,
} from './serviceTasks';

const helloWorld = SERVICE_TASK_TYPES[0];

/** 拼出 BPMN 里存的表达式：`${...}` */
const dollar = (body: string): string => ['$', body].join('');

/** 拼出设计器写的字符串字面量：`${'<json>'}` */
const literal = (json: string): string => dollar(`{'${json}'}`);

/** 拆出字面量里的 JSON（顺带验证外层就是带引号的美元大括号） */
const jsonOf = (expression: string): any => {
  const matched = /^\$\{'(.*)'\}$/s.exec(expression);
  if (!matched) throw new Error(`不是字面量表达式: ${expression}`);
  return JSON.parse(matched[1].replace(/\\(.)/g, '$1'));
};

/** 带参数的假服务：验证参数按声明收集、转义 */
const demoType: ServiceTaskType = {
  code: 'serviceTask:demo',
  labelId: 'demo',
  defaultLabel: 'Demo',
  hintId: 'demoHint',
  hint: '演示用',
  params: [
    { key: 'text', labelId: 'text', defaultLabel: '文本', type: 'string' },
    { key: 'count', labelId: 'count', defaultLabel: '数量', type: 'number' },
  ],
};

describe('服务任务表达式', () => {
  it('生成的是 JSON 信封的字符串字面量，不拼可执行 UEL', () => {
    const expression = buildServiceTaskExpression(helloWorld);

    expect(expression).toMatch(/^\$\{'.*'\}$/);
    expect(expression).not.toContain('helloService.execute');
    expect(jsonOf(expression)).toEqual({
      expressionType: 'serviceTask:helloWorld',
      params: {},
    });
  });

  it('参数只按声明收集，数字转成数值，空值不写', () => {
    const json = jsonOf(
      buildServiceTaskExpression(demoType, {
        text: 'abc',
        count: '3',
        // 没声明的参数不带过去
        other: 'x',
      }),
    );

    expect(json.params).toEqual({ text: 'abc', count: 3 });
    expect(
      jsonOf(buildServiceTaskExpression(demoType, { text: '', count: 5 }))
        .params,
    ).toEqual({ count: 5 });
  });

  it('参数里的引号和反斜杠会转义，不会破坏字面量', () => {
    const expression = buildServiceTaskExpression(demoType, {
      text: "O'Brien\\path",
    });

    // 外层仍是完整的 ${'...'}，反解回来还是原值
    expect(jsonOf(expression).params.text).toBe("O'Brien\\path");
  });

  it('能解析回选中的服务与参数', () => {
    const expression = buildServiceTaskExpression(helloWorld);
    expect(parseServiceTaskExpression(expression)).toEqual({
      code: 'serviceTask:helloWorld',
      params: {},
    });
  });

  it('不是设计器写的信封一律返回 null', () => {
    // 手写的代理表达式
    expect(parseServiceTaskExpression(dollar('{helloService}'))).toBeNull();
    // 老节点：实现类
    expect(
      parseServiceTaskExpression('com.tjava.app.bpm.service.HelloService'),
    ).toBeNull();
    // 未注册的服务
    expect(
      parseServiceTaskExpression(
        literal('{"expressionType":"serviceTask:formatDisk","params":{}}'),
      ),
    ).toBeNull();
    // 流转条件的信封不是服务
    expect(
      parseServiceTaskExpression(
        literal('{"expressionType":"sequenceFlowCondition","params":{}}'),
      ),
    ).toBeNull();
    // 坏 JSON
    expect(parseServiceTaskExpression(literal('not json'))).toBeNull();
    expect(parseServiceTaskExpression(undefined)).toBeNull();
  });

  it('服务列表与后端 expressionType 对应', () => {
    expect(helloWorld.code).toBe('serviceTask:helloWorld');
    expect(findServiceTaskType('serviceTask:helloWorld')).toBe(helloWorld);
    expect(findServiceTaskType('serviceTask:nope')).toBeUndefined();
  });
});
