import { useIntl } from '@umijs/max';
import { Empty, Flex, Spin, Tag, Typography } from 'antd';
import { createStyles } from 'antd-style';
import FilePreview, { useFilePreview } from '@/components/FilePreview';
import { attachmentFileId, formatDateTime, formatSize } from './format';

const useStyles = createStyles(({ token }) => ({
  wrap: { padding: 16 },
  groupTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 11,
    color: token.colorTextSecondary,
    padding: '12px 0 4px',
  },
  fileRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 0',
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
    fontSize: 12,
  },
  fileName: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileMeta: { fontSize: 10, color: token.colorTextTertiary, display: 'block' },
  fileSize: { fontSize: 11, color: token.colorTextTertiary, flex: '0 0 auto' },
  center: { padding: '24px 0', textAlign: 'center' },
}));

type Props = {
  /** 已提交的附件（attachments 接口） */
  items?: Runtime.ProcessAttachmentItem[];
  /** 本次审批待提交的草稿（上传后、点通过/拒绝前） */
  drafts?: Runtime.ProcessAttachmentItem[];
  loading?: boolean;
  onRemoveDraft: (id: string) => void;
};

/**
 * 「附件」标签页：只读展示，按来源分组。
 *
 * 上传入口只在右侧审批面板（附件要随审批意见一起提交），这里不再重复放上传区 ——
 * 旁观 / 已完成实例没有提交动作，摆一个传不上去的拖拽区只会误导。
 * 草稿与已提交分开渲染：草稿标「待提交」并允许移除。
 */
const AttachmentPanel: React.FC<Props> = ({
  items,
  drafts = [],
  loading,
  onRemoveDraft,
}) => {
  const { styles } = useStyles();
  const intl = useIntl();
  const {
    open: openPreview,
    close: closePreview,
    file: previewFile,
  } = useFilePreview();

  const groups = [
    {
      key: 'start' as const,
      title: intl.formatMessage({
        id: 'pages.admin.process.attachment.start',
        defaultMessage: '发起时提交',
      }),
      color: undefined as string | undefined,
      list: (items ?? []).filter((item) => item.category === 'start'),
      draftList: [] as Runtime.ProcessAttachmentItem[],
    },
    {
      key: 'approval' as const,
      title: intl.formatMessage({
        id: 'pages.admin.process.attachment.approval',
        defaultMessage: '审批过程补充',
      }),
      color: 'processing',
      list: (items ?? []).filter((item) => item.category === 'approval'),
      draftList: drafts,
    },
  ];

  const renderRow = (item: Runtime.ProcessAttachmentItem, isDraft = false) => (
    <div key={item.id} className={styles.fileRow}>
      <div className={styles.fileName}>
        {/* 已落库的附件走后端内容接口；草稿还没绑定任务，无法预览 / 下载 */}
        {isDraft ? (
          item.name
        ) : (
          <Typography.Link
            style={{ cursor: 'pointer' }}
            onClick={() =>
              openPreview({
                name: item.name,
                fileId: attachmentFileId(item.id),
                size: item.size,
              })
            }
          >
            {item.name}
          </Typography.Link>
        )}
        <span className={styles.fileMeta}>
          {[
            item.uploaderName,
            item.nodeName,
            item.uploadedAt ? formatDateTime(item.uploadedAt) : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      {isDraft && (
        <Tag color="warning" style={{ marginInlineEnd: 0 }}>
          {intl.formatMessage({
            id: 'pages.admin.process.approval.draft',
            defaultMessage: '待提交',
          })}
        </Tag>
      )}
      <span className={styles.fileSize}>{formatSize(item.size)}</span>
      {isDraft && (
        <Typography.Link onClick={() => onRemoveDraft(item.id)}>
          {intl.formatMessage({
            id: 'common.remove',
            defaultMessage: '移除',
          })}
        </Typography.Link>
      )}
    </div>
  );

  return (
    <div className={styles.wrap}>
      {loading && !items ? (
        <div className={styles.center}>
          <Spin />
        </div>
      ) : (
        groups.map((group) => {
          const total = group.list.length + group.draftList.length;
          return (
            <div key={group.key}>
              <div className={styles.groupTitle}>
                {group.title}
                <Tag color={group.color} style={{ marginInlineEnd: 0 }}>
                  {total}
                </Tag>
              </div>
              {total > 0 ? (
                <>
                  {group.list.map((item) => renderRow(item))}
                  {group.draftList.map((item) => renderRow(item, true))}
                </>
              ) : (
                <Flex justify="center">
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={intl.formatMessage({
                      id: 'pages.admin.process.attachment.empty',
                      defaultMessage: '暂无附件',
                    })}
                  />
                </Flex>
              )}
            </div>
          );
        })
      )}
      <FilePreview file={previewFile} onClose={closePreview} />
    </div>
  );
};

export default AttachmentPanel;
