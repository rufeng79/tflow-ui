import { BookOutlined } from '@ant-design/icons';
import { history, useIntl } from '@umijs/max';
import { Button, Tooltip } from 'antd';
import React from 'react';
import { LangDropdown } from './LangDropdown';
import useHeaderActionStyles from './style';
import { VersionDropdown } from './VersionDropdown';

export const DocLink: React.FC = () => {
  const { styles } = useHeaderActionStyles();
  const intl = useIntl();
  const docTitle = intl.formatMessage({
    id: 'common.userGuide',
    defaultMessage: '使用文档',
  });
  return (
    <Tooltip title={docTitle}>
      <Button
        type="text"
        className={styles.action}
        icon={<BookOutlined />}
        aria-label={docTitle}
        onClick={() => {
          history.push('/welcome');
        }}
      />
    </Tooltip>
  );
};

export { LangDropdown, VersionDropdown };
