import { getLocaleByPath } from '@formily/core';
import { describe, expect, it } from 'vitest';
import {
  resolveValidateLanguage,
  syncValidateLanguage,
} from './validateLocale';

/** 切到某个应用语言后，formily 给 required 规则取的文案 */
const requiredOf = (locale: string) => {
  syncValidateLanguage(locale);
  return getLocaleByPath('required');
};

describe('resolveValidateLanguage', () => {
  it('项目支持的 8 种语言各有对应校验语言', () => {
    expect(resolveValidateLanguage('zh-CN')).toBe('zh-CN');
    expect(resolveValidateLanguage('zh-TW')).toBe('zh-TW');
    expect(resolveValidateLanguage('en-US')).toBe('en-US');
    // formily 只有 ja，没有 ja-JP
    expect(resolveValidateLanguage('ja-JP')).toBe('ja');
    expect(resolveValidateLanguage('pt-BR')).toBe('pt-BR');
    expect(resolveValidateLanguage('id-ID')).toBe('id-ID');
    expect(resolveValidateLanguage('bn-BD')).toBe('bn-BD');
    expect(resolveValidateLanguage('fa-IR')).toBe('fa-IR');
  });

  it('大小写不敏感，只给语言段也能收敛', () => {
    expect(resolveValidateLanguage('ZH-cn')).toBe('zh-CN');
    expect(resolveValidateLanguage('zh')).toBe('zh-CN');
    expect(resolveValidateLanguage('en')).toBe('en-US');
    expect(resolveValidateLanguage('pt')).toBe('pt-BR');
  });

  it('不认识的语言回退英文', () => {
    expect(resolveValidateLanguage('ko-KR')).toBe('en-US');
    expect(resolveValidateLanguage('')).toBe('en-US');
    expect(resolveValidateLanguage(undefined)).toBe('en-US');
  });
});

describe('syncValidateLanguage', () => {
  it('中文环境用中文提示', () => {
    expect(requiredOf('zh-CN')).toBe('该字段是必填字段');
  });

  it('英文环境用英文提示', () => {
    expect(requiredOf('en-US')).toBe('The field value is required');
  });

  it('繁体中文用繁体提示', () => {
    expect(requiredOf('zh-TW')).toBe('該字段是必填字段');
  });

  it('日文用日文提示', () => {
    expect(requiredOf('ja-JP')).toBe('この項目は必須です');
  });

  it('formily 没带的 4 种语言补齐文案', () => {
    expect(requiredOf('pt-BR')).toBe('Este campo é obrigatório');
    expect(requiredOf('id-ID')).toBe('Kolom ini wajib diisi');
    expect(requiredOf('bn-BD')).toBe('এই ফিল্ডটি পূরণ করা আবশ্যক');
    expect(requiredOf('fa-IR')).toBe('این فیلد الزامی است');
  });

  it('其他规则也跟着语言走，占位符保留', () => {
    syncValidateLanguage('zh-CN');
    expect(getLocaleByPath('maxLength')).toBe(
      '长度或条目数不能大于{{maxLength}}',
    );

    syncValidateLanguage('pt-BR');
    expect(getLocaleByPath('maxLength')).toBe(
      'O comprimento deve ser no máximo {{maxLength}}',
    );

    syncValidateLanguage('en-US');
    expect(getLocaleByPath('maxLength')).toBe(
      'The field length or number of entries must be at most {{maxLength}}',
    );
  });

  it('补上 formily ja 里拼错的 const 键', () => {
    syncValidateLanguage('ja-JP');
    expect(getLocaleByPath('const')).toBe(
      'フィールド値は{{const}}と等しくなければなりません',
    );
  });

  it('不认识的语言回退英文提示', () => {
    expect(requiredOf('ko-KR')).toBe('The field value is required');
  });
});
