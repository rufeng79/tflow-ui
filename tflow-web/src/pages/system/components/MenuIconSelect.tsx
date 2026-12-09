import { ProFormSelect } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Space } from 'antd';
import React from 'react';
import { MENU_ICON_NAMES, renderMenuIcon } from '@/utils/menuIcons';

type Props = {
  /** 表单字段名 */
  name: string;
  /** 表单标签 */
  label: React.ReactNode;
};

/** 菜单图标选择器：下拉里直接显示「图标 + 名称」 */
const MenuIconSelect: React.FC<Props> = ({ name, label }) => {
  const intl = useIntl();
  return (
    <ProFormSelect
      name={name}
      label={label}
      options={MENU_ICON_NAMES.map((n) => ({ label: n, value: n }))}
      fieldProps={{
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: intl.formatMessage({
          id: 'pages.system.permission.iconPlaceholder',
          defaultMessage: '请选择图标',
        }),
        optionRender: (option) => (
          <Space size={8}>
            {renderMenuIcon(String(option.value))}
            <span>{option.label}</span>
          </Space>
        ),
        labelRender: ({ value }) => (
          <Space size={8}>
            {renderMenuIcon(String(value))}
            <span>{String(value)}</span>
          </Space>
        ),
      }}
    />
  );
};

export default MenuIconSelect;
