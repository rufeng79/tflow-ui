import { UserOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Input, Select, Space, Tag } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import {
  listAllPositions,
  listPositionLevels,
} from '@/services/system/positions';
import { listAllRoles } from '@/services/system/roles';
import { listAllUsers } from '@/services/system/users';
import PositionSelectModal from './PositionSelectModal';
import RoleSelectModal from './RoleSelectModal';
import UserSelectModal from './UserSelectModal';

/** 数据源：用户（指定人 / 候选人）、职务（候选职务）、职级（候选职级）或角色（候选角色） */
export type PickerSource = 'user' | 'position' | 'level' | 'role';

type AssigneePickerProps = {
  /** 数据源 */
  source: PickerSource;
  /** 是否多选（候选人 / 候选职务 / 候选角色） */
  multiple?: boolean;
  /** 单个值，或逗号分隔的多个值 */
  value?: string;
  onChange?: (value?: string) => void;
  placeholder?: string;
};

/**
 * 处理人选择器。
 *
 * - 指定人（单选）：只读输入框 + 按钮，点击按钮弹出「用户选择」弹窗
 * - 候选人（多选）：标签形式展示已选用户 + 按钮，点击按钮弹出「用户选择」弹窗
 * - 候选职务（多选）：标签形式展示已选职务 + 按钮，点击按钮弹出「职务选择」弹窗（职务树）
 * - 候选职级（多选）：直接下拉选职级（职级是职务字典里的一列，量级很小，不需要弹窗）
 * - 候选角色（多选）：标签形式展示已选角色 + 按钮，点击按钮弹出「角色选择」弹窗（分页列表）
 *
 * 多选时值用逗号分隔，与 flowable 的
 * candidateUsers / candidateGroups 一致。
 */
const AssigneePicker: React.FC<AssigneePickerProps> = ({
  source,
  multiple = false,
  value,
  onChange,
  placeholder,
}) => {
  const intl = useIntl();
  /** 选择弹窗 */
  const [modalOpen, setModalOpen] = useState(false);
  /** 值 → 展示名称 */
  const [labelMap, setLabelMap] = useState<Map<string, string>>(new Map());
  /** 职务 id 集合：用来识别节点上残留的旧版职务编码 */
  const [positionIds, setPositionIds] = useState<Set<string>>(new Set());
  /** 候选职级的下拉选项（value 是职级值的字符串） */
  const [levelOptions, setLevelOptions] = useState<
    { label: string; value: string }[]
  >([]);

  // 拉取对应数据源，用于把编码翻译成名称
  useEffect(() => {
    let canceled = false;

    const load = async () => {
      let map = new Map<string, string>();
      let ids = new Set<string>();
      let options: { label: string; value: string }[] = [];
      try {
        if (source === 'user') {
          const res = await listAllUsers();
          map = new Map(
            (res?.data ?? []).map((u) => [
              u.username,
              u.displayName || u.username,
            ]),
          );
        } else if (source === 'position') {
          const res = await listAllPositions();
          // 存 id 不存编码：posCode 是业务可改的字段，改了名字历史候选池就对不上。
          // 展示用「职务名称（职务编码）」，两个键都建：新节点存 id，
          // 老节点存的还是 posCode，不建的话刷新后只剩一串编码认不出来。
          map = new Map();
          ids = new Set();
          (res?.data ?? []).forEach((p) => {
            const label = p.posCode
              ? `${p.posName}（${p.posCode}）`
              : p.posName;
            const id = String(p.id);
            ids.add(id);
            map.set(id, label);
            if (p.posCode) map.set(p.posCode, label);
          });
        } else if (source === 'level') {
          const res = await listPositionLevels();
          options = (res?.data ?? []).map((item) => {
            const level = String(item.posLevel);
            const label = item.posLevelName
              ? `${item.posLevelName}（${level}）`
              : intl.formatMessage(
                  {
                    id: 'pages.admin.flows.bpmnDesigner.property.levelOption',
                    defaultMessage: '职级 {level}',
                  },
                  { level },
                );
            return { label, value: level };
          });
          map = new Map(options.map((item) => [item.value, item.label]));
        } else {
          const res = await listAllRoles();
          map = new Map(
            (res?.data ?? []).map((r) => [String(r.id), r.roleName]),
          );
        }
      } catch {
        map = new Map();
      }
      if (!canceled) {
        setLabelMap(map);
        setPositionIds(ids);
        setLevelOptions(options);
      }
    };

    void load();
    return () => {
      canceled = true;
    };
  }, [source, intl]);

  const selected = useMemo(
    () => (value ? value.split(',').filter(Boolean) : []),
    [value],
  );

  const labelOf = (value: string) => labelMap.get(value) || value;

  /**
   * 展示文案。
   *
   * 职务的 label 本身就是「名称（编码）」，不再重复拼编码；
   * 用户 / 角色仍然拼上原始值（用户名 / id），便于核对。
   */
  const displayOf = (value: string) =>
    source === 'position' ? labelOf(value) : `${labelOf(value)} (${value})`;

  /**
   * 节点上残留的旧版职务编码。
   *
   * 职务候选改成存 id 之后，老流程里存的 posCode 后端已经匹配不到人；
   * 仍然能把名称显示出来，但必须提醒重新选一次，否则上线后会静默跳过该节点。
   */
  const legacyValues =
    source === 'position' && positionIds.size > 0
      ? selected.filter((item) => !positionIds.has(item))
      : [];

  // 候选职级：职级是职务字典里的一列，量级很小，直接用下拉选，不走弹窗
  if (source === 'level') {
    return (
      <Select
        mode="multiple"
        allowClear
        showSearch
        optionFilterProp="label"
        placeholder={placeholder}
        value={selected}
        options={levelOptions}
        onChange={(next: unknown) => {
          // rc-select 的 ValueType 默认是 any：单选给单个值、多选给数组、清空给 undefined。
          // 统一归一化成编码数组，避免 mode 被改动后又出现 next.join is not a function。
          const codes = Array.isArray(next)
            ? next.map(String)
            : next == null || next === ''
              ? []
              : [String(next)];
          onChange?.(codes.length > 0 ? codes.join(',') : undefined);
        }}
      />
    );
  }

  const handleOk = (values: string[]) => {
    setModalOpen(false);
    onChange?.(values.join(',') || undefined);
  };

  const handleCancel = () => setModalOpen(false);

  const buttonTitle =
    source === 'position'
      ? intl.formatMessage({
          id: 'pages.admin.flows.bpmnDesigner.selectModal.positionTitle',
          defaultMessage: '选择职务',
        })
      : source === 'role'
        ? intl.formatMessage({
            id: 'pages.admin.flows.bpmnDesigner.selectModal.roleTitle',
            defaultMessage: '选择角色',
          })
        : intl.formatMessage({
            id: 'pages.admin.flows.bpmnDesigner.userModal.select',
            defaultMessage: '选择用户',
          });

  const pickerButton = (
    <Button
      icon={<UserOutlined />}
      title={buttonTitle}
      onClick={() => setModalOpen(true)}
    />
  );

  const modal =
    source === 'position' ? (
      <PositionSelectModal
        open={modalOpen}
        selectedIds={selected}
        onCancel={handleCancel}
        onOk={handleOk}
      />
    ) : source === 'role' ? (
      <RoleSelectModal
        open={modalOpen}
        selectedIds={selected}
        onCancel={handleCancel}
        onOk={handleOk}
      />
    ) : (
      <UserSelectModal
        open={modalOpen}
        multiple={multiple}
        selectedUsernames={selected}
        onCancel={handleCancel}
        onOk={handleOk}
      />
    );

  // 指定人：只读输入框 + 按钮
  if (!multiple) {
    const display = selected.map(displayOf).join('、');
    return (
      <>
        <Space.Compact className="w-full">
          <Input
            readOnly
            style={{ flex: 1, minWidth: 0 }}
            value={display}
            placeholder={placeholder}
          />
          {pickerButton}
        </Space.Compact>
        {modal}
      </>
    );
  }

  // 多选：标签形式展示已选项，可以单独移除
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="flex min-h-8 flex-1 flex-wrap items-center gap-1 rounded-md border border-[var(--ant-color-border)] px-1.5 py-1">
          {selected.length === 0 && (
            <span className="pl-1 text-[var(--ant-color-text-placeholder)]">
              {placeholder}
            </span>
          )}
          {selected.map((value) => (
            <Tag
              key={value}
              variant="outlined"
              closable
              title={displayOf(value)}
              onClose={(e) => {
                // 交给表单值驱动移除，避免标签只隐藏不消失
                e.preventDefault();
                onChange?.(
                  selected.filter((item) => item !== value).join(',') ||
                    undefined,
                );
              }}
            >
              {labelOf(value)}
            </Tag>
          ))}
        </div>
        {pickerButton}
      </div>
      {legacyValues.length > 0 && (
        <div className="mt-1 text-xs text-[var(--ant-color-warning-text)]">
          {intl.formatMessage(
            {
              id: 'pages.admin.flows.bpmnDesigner.property.assigneeLegacyCode',
              defaultMessage:
                'These positions still use the old code ({codes}); matching now runs on position IDs, so please select them again before saving',
            },
            { codes: legacyValues.join('、') },
          )}
        </div>
      )}
      {modal}
    </>
  );
};

export default AssigneePicker;
