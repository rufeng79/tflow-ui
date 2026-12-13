/**
 * 移动端表单渲染
 *
 * 输入来自 `utils/schema.ts` 拍平的字段清单，两种模式：
 *   - 只读（readOnly）：申请内容、已审批节点的表单快照，按设计器顺序展示「标题 / 值」
 *   - 可填写：当前节点表单，通过 / 提交时带着往下流转
 *
 * 不引 formily：移动端只要「能看清、能填对」，用原生控件 + antd-mobile 的选择器即可。
 */

import { Picker, Switch } from 'antd-mobile';
import dayjs from 'dayjs';
import type { ChangeEvent } from 'react';
import { useState } from 'react';
import FileItem from '@/components/FileItem';
import { CloseIcon, FileIcon, PlusIcon } from '@/components/icons';
import { uploadFile } from '@/services/runtime';
import {
  fileListOf,
  formatFieldValue,
  getValueByPath,
  isEmptyValue,
  isPlainObject,
  type SchemaField,
} from '@/utils/schema';
import { buildArrayTable, EMPTY_VALUE } from '@/utils/task';
import styles from './MobileForm.module.css';

interface Props {
  fields: SchemaField[];
  values: Record<string, unknown>;
  readOnly?: boolean;
  onChange?: (path: string, value: unknown) => void;
  /** 提交校验后置 true：必填未填的字段标红 */
  showErrors?: boolean;
  onNotice?: (message: string) => void;
  /** 字段名已经在外面（卡片标题）展示了，隐藏行内标签，避免重复 */
  hideLabel?: boolean;
}

/** 多选值的最大数量不做限制，但 UI 上按数组处理 */
function asArray(value: unknown): Array<string | number> {
  if (Array.isArray(value))
    return value.filter((item) => typeof item !== 'object') as Array<
      string | number
    >;
  if (value === undefined || value === null || value === '') return [];
  return [value as string | number];
}

export default function MobileForm({
  fields,
  values,
  readOnly = false,
  onChange,
  showErrors = false,
  onNotice,
  hideLabel = false,
}: Props) {
  const [pickerPath, setPickerPath] = useState<string | null>(null);
  const [uploadingPath, setUploadingPath] = useState<string | null>(null);

  if (fields.length === 0) return null;

  const handlePickFiles = async (
    field: SchemaField,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0 || !onChange) return;

    setUploadingPath(field.path);
    try {
      const uploaded: Array<Record<string, unknown>> = [];
      for (const file of picked) {
        const info = await uploadFile(file);
        uploaded.push({
          uid: `u-${info.id}`,
          name: info.name,
          size: info.size ?? file.size,
          ext: info.ext,
          contentType: info.contentType,
          id: info.id,
          url: info.url,
        });
      }
      const current = Array.isArray(getValueByPath(values, field.path))
        ? (getValueByPath(values, field.path) as unknown[])
        : [];
      onChange(field.path, [...current, ...uploaded]);
    } catch (error) {
      onNotice?.((error as Error).message || '附件上传失败');
    } finally {
      setUploadingPath(null);
    }
  };

  const removeFile = (field: SchemaField, key: string) => {
    if (!onChange) return;
    const files = fileListOf(getValueByPath(values, field.path));
    onChange(
      field.path,
      files.filter((file) => file.key !== key),
    );
  };

  /** 值区域：附件 / 明细表 / 普通文本三类 */
  const renderValue = (field: SchemaField) => {
    const value = getValueByPath(values, field.path);

    // Upload 字段放宽；其余字段靠值猜，必须带 Upload 特征，否则明细行会被当附件
    const files = fileListOf(value, { strict: field.component !== 'upload' });
    if (field.component === 'upload' || files.length > 0) {
      if (files.length === 0) return <span className={styles.empty}>—</span>;
      return (
        <div className={styles.files}>
          {files.map((file) => (
            <FileItem
              key={file.key}
              name={file.name}
              fileId={file.fileId}
              size={file.size}
              ext={file.ext}
              contentType={file.contentType}
              onNotice={onNotice}
            />
          ))}
        </div>
      );
    }

    // 明细表：列名用 schema 里子字段的 title（没配 title 才退回键名）
    const labels = field.itemFields
      ? Object.fromEntries(
          field.itemFields.map((item) => [item.key, item.label]),
        )
      : undefined;
    const table = Array.isArray(value)
      ? buildArrayTable(value, labels)
      : isPlainObject(value)
        ? buildArrayTable([value], labels)
        : undefined;
    if (table) {
      return (
        <table className={styles.table}>
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th
                  key={column.key}
                  className={column.align === 'right' ? styles.cellRight : ''}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((cells, rowIndex) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 明细行无稳定 id，顺序即业务顺序
              <tr key={rowIndex}>
                {cells.map((text, cellIndex) => (
                  <td
                    key={table.columns[cellIndex].key}
                    className={
                      table.columns[cellIndex].align === 'right'
                        ? styles.cellRight
                        : ''
                    }
                  >
                    {text}
                  </td>
                ))}
              </tr>
            ))}
            {table.total && (
              <tr>
                <td
                  colSpan={table.columns.length - 1}
                  className={styles.totalLabel}
                >
                  合计
                </td>
                <td className={styles.totalValue}>{table.total}</td>
              </tr>
            )}
          </tbody>
        </table>
      );
    }

    const text = formatFieldValue(field, value);
    return (
      <span className={text === EMPTY_VALUE ? styles.empty : undefined}>
        {text}
      </span>
    );
  };

  const renderControl = (field: SchemaField) => {
    const raw = getValueByPath(values, field.path);
    const invalid = showErrors && field.required && isEmptyValue(raw);

    // 对象数组（明细表）：一行一张卡，名称独占一行，数量/金额并排
    if (field.component === 'array') {
      const list = Array.isArray(raw) ? raw.filter(isPlainObject) : [];
      const itemFields = field.itemFields ?? [];
      const primary =
        itemFields.find((item) => item.component !== 'number') ?? itemFields[0];
      const rest = itemFields.filter((item) => item !== primary);
      const amountKey = itemFields.find(
        (item) =>
          item.component === 'number' &&
          /金额|amount|money|price|小计|subtotal/i.test(
            `${item.label}${item.key}`,
          ),
      )?.key;
      const total = amountKey
        ? list.reduce((sum, item) => {
            const num = Number(item[amountKey]);
            return sum + (Number.isFinite(num) ? num : 0);
          }, 0)
        : undefined;

      const updateItem = (index: number, key: string, value: unknown) => {
        onChange?.(
          field.path,
          list.map((item, i) =>
            i === index ? { ...item, [key]: value } : item,
          ),
        );
      };

      return (
        <div className={styles.items}>
          {list.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 明细行无稳定 id，顺序即业务顺序
            <div className={styles.itemCard} key={index}>
              <div className={styles.itemTop}>
                {primary && (
                  <input
                    className={styles.itemName}
                    type="text"
                    value={
                      item[primary.key] === undefined ||
                      item[primary.key] === null
                        ? ''
                        : String(item[primary.key])
                    }
                    placeholder={primary.placeholder ?? primary.label}
                    onChange={(event) =>
                      updateItem(index, primary.key, event.target.value)
                    }
                  />
                )}
                <button
                  type="button"
                  className={styles.itemDel}
                  aria-label="删除该行"
                  onClick={() =>
                    onChange?.(
                      field.path,
                      list.filter((_, i) => i !== index),
                    )
                  }
                >
                  <CloseIcon size={13} />
                </button>
              </div>

              {rest.length > 0 && (
                <div className={styles.itemBottom}>
                  {rest.map((sub) => (
                    <label className={styles.miniField} key={sub.key}>
                      <span>{sub.label}</span>
                      <input
                        type="text"
                        inputMode={
                          sub.component === 'number' ? 'decimal' : 'text'
                        }
                        value={
                          item[sub.key] === undefined || item[sub.key] === null
                            ? ''
                            : String(item[sub.key])
                        }
                        placeholder={sub.placeholder ?? '0'}
                        onChange={(event) => {
                          const text = event.target.value;
                          if (sub.component !== 'number') {
                            updateItem(index, sub.key, text);
                            return;
                          }
                          const num = Number(text);
                          updateItem(
                            index,
                            sub.key,
                            text === '' || !Number.isFinite(num) ? text : num,
                          );
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}

          <button
            type="button"
            className={styles.addRow}
            onClick={() => onChange?.(field.path, [...list, {}])}
          >
            <PlusIcon size={13} />
            添加一行
          </button>

          {total !== undefined && total > 0 && (
            <div className={styles.sumLine}>
              合计
              <span className={styles.sumValue}>
                ¥&nbsp;
                {total.toLocaleString('zh-CN', {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          )}
        </div>
      );
    }

    if (field.component === 'upload') {
      const files = fileListOf(raw);
      return (
        <div>
          {files.length === 0 ? (
            <div className={styles.empty}>未上传</div>
          ) : (
            <div className={styles.fileChips}>
              {files.map((file) => (
                <span key={file.key} className={styles.fileChip}>
                  <FileIcon size={12} />
                  <span className={styles.fileChipName}>{file.name}</span>
                  <button
                    type="button"
                    className={styles.fileChipRemove}
                    aria-label="移除附件"
                    onClick={() => removeFile(field, file.key)}
                  >
                    <CloseIcon size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <label className={styles.uploadButton}>
            <PlusIcon size={13} />
            {uploadingPath === field.path ? '上传中…' : '添加附件'}
            <input
              type="file"
              multiple
              hidden
              disabled={uploadingPath === field.path}
              onChange={(event) => handlePickFiles(field, event)}
            />
          </label>
        </div>
      );
    }

    if (field.component === 'switch') {
      return (
        <Switch
          checked={raw === true || raw === 'true' || raw === 1}
          onChange={(checked) => onChange?.(field.path, checked)}
        />
      );
    }

    if (
      field.options &&
      (field.component === 'radio' || field.component === 'checkbox')
    ) {
      const selected = asArray(raw);
      const multiple = field.component === 'checkbox';
      return (
        <div className={styles.chips}>
          {field.options.map((option) => {
            const active = selected.some(
              (item) => String(item) === String(option.value),
            );
            return (
              <button
                key={String(option.value)}
                type="button"
                className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                onClick={() => {
                  if (multiple) {
                    const next = active
                      ? selected.filter(
                          (item) => String(item) !== String(option.value),
                        )
                      : [...selected, option.value];
                    onChange?.(field.path, next);
                  } else {
                    onChange?.(field.path, option.value);
                  }
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (field.options && field.component === 'select') {
      const label = field.options.find(
        (option) => String(option.value) === String(raw),
      )?.label;
      return (
        <>
          <button
            type="button"
            className={`${styles.input} ${styles.selectTrigger} ${
              invalid ? styles.inputError : ''
            }`}
            onClick={() => setPickerPath(field.path)}
          >
            <span className={label ? undefined : styles.placeholder}>
              {label ?? field.placeholder ?? '请选择'}
            </span>
          </button>
          <Picker
            columns={[
              field.options.map((option) => ({
                label: option.label,
                value: String(option.value),
              })),
            ]}
            visible={pickerPath === field.path}
            onClose={() => setPickerPath(null)}
            onConfirm={(picked) => {
              const value = picked[0];
              const hit = field.options?.find(
                (option) => String(option.value) === String(value),
              );
              onChange?.(field.path, hit ? hit.value : value);
            }}
          />
        </>
      );
    }

    if (field.component === 'date') {
      const text = raw ? dayjs(String(raw)).format('YYYY-MM-DD') : '';
      return (
        <input
          type="date"
          className={`${styles.input} ${invalid ? styles.inputError : ''}`}
          value={text}
          onChange={(event) => onChange?.(field.path, event.target.value)}
        />
      );
    }

    if (field.component === 'textarea') {
      return (
        <textarea
          className={`${styles.textarea} ${invalid ? styles.inputError : ''}`}
          value={raw === undefined || raw === null ? '' : String(raw)}
          placeholder={field.placeholder}
          onChange={(event) => onChange?.(field.path, event.target.value)}
        />
      );
    }

    const numeric = field.component === 'number';
    return (
      <input
        type="text"
        inputMode={numeric ? 'decimal' : 'text'}
        className={`${styles.input} ${invalid ? styles.inputError : ''}`}
        value={raw === undefined || raw === null ? '' : String(raw)}
        placeholder={field.placeholder}
        onChange={(event) => {
          const text = event.target.value;
          if (!numeric) {
            onChange?.(field.path, text);
            return;
          }
          const num = Number(text);
          onChange?.(
            field.path,
            text === '' || !Number.isFinite(num) ? text : num,
          );
        }}
      />
    );
  };

  if (readOnly) {
    return (
      <div className={styles.list}>
        {fields.map((field) => {
          const value = getValueByPath(values, field.path);
          const labels = field.itemFields
            ? Object.fromEntries(
                field.itemFields.map((item) => [item.key, item.label]),
              )
            : undefined;
          const table = Array.isArray(value)
            ? buildArrayTable(value, labels)
            : isPlainObject(value)
              ? buildArrayTable([value], labels)
              : undefined;
          const block =
            field.component === 'upload' ||
            fileListOf(value, { strict: true }).length > 0 ||
            Boolean(table) ||
            (typeof value === 'string' && value.length > 28);

          return (
            <div
              key={field.path}
              className={`${styles.row} ${block ? styles.rowBlock : ''}`}
            >
              <span className={styles.label}>{field.label}</span>
              <div className={styles.value}>{renderValue(field)}</div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {fields.map((field) => (
        <div key={field.path} className={styles.field}>
          {!hideLabel && (
            <span className={styles.fieldLabel}>
              {field.label}
              {field.required && <i className={styles.required}>*</i>}
            </span>
          )}
          {renderControl(field)}
          {showErrors &&
            field.required &&
            isEmptyValue(getValueByPath(values, field.path)) && (
              <div className={styles.error}>该项为必填</div>
            )}
        </div>
      ))}
    </div>
  );
}
