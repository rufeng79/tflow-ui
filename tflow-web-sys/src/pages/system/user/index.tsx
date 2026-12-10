import {
  DownloadOutlined,
  PlusOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import type { ActionType, ProColumns } from "@ant-design/pro-components";
import {
  ModalForm,
  PageContainer,
  ProFormSelect,
  ProFormText,
  ProTable,
} from "@ant-design/pro-components";
import { Access, FormattedMessage, useAccess, useIntl } from "@umijs/max";
import { App, Button, Tag } from "antd";
import dayjs from "dayjs";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  createUser,
  downloadUserImportTemplate,
  exportUsers,
  importUsers,
  listAllUsers,
  listUsers,
  resetUserPassword,
  updateUser,
} from "@/services/system/users";
import AdminUnbindMfaModal from "../components/AdminUnbindMfaModal";
import ImportExcelModal from "../components/ImportExcelModal";
import type { PasswordResult } from "../components/PasswordResultModal";
import PasswordResultModal from "../components/PasswordResultModal";
import UserExtraRoleDrawer from "../components/UserExtraRoleDrawer";
import UserMoreActions from "../components/UserMoreActions";
import UserPostDrawer from "../components/UserPostDrawer";
import { formatDateTime } from "../utils";

/** 弹框里除了账号密码，还要带上当前场景的文案 */
type PasswordPrompt = PasswordResult & {
  title: string;
  description: string;
};

const User: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message } = App.useApp();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [editing, setEditing] = useState<Sys.User | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  /** 全量用户（用于「直属上级」下拉） */
  const [allUsers, setAllUsers] = useState<Sys.User[]>([]);
  /** 「分配岗位」抽屉 */
  const [postTarget, setPostTarget] = useState<Sys.User | undefined>();
  const [postOpen, setPostOpen] = useState(false);
  /** 「额外角色」抽屉 */
  const [extraRoleTarget, setExtraRoleTarget] = useState<
    Sys.User | undefined
  >();
  const [extraRoleOpen, setExtraRoleOpen] = useState(false);
  /** 「批量导入用户」弹窗 */
  const [importOpen, setImportOpen] = useState(false);
  /** 创建 / 重置密码成功后的一次性密码弹窗 */
  const [passwordPrompt, setPasswordPrompt] = useState<PasswordPrompt>();
  const [passwordOpen, setPasswordOpen] = useState(false);
  /** 「解绑 MFA」弹框的目标用户 */
  const [unbindMfaTarget, setUnbindMfaTarget] = useState<Sys.User>();

  useEffect(() => {
    listAllUsers().then((res) => setAllUsers(res?.data ?? []));
  }, []);

  /** 重置密码：成功后弹框展示新密码 */
  const handleResetPassword = async (record: Sys.User) => {
    try {
      const res = await resetUserPassword(record.id);
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: "pages.system.user.resetPwdSuccess",
            defaultMessage: "密码已重置",
          })
        );
        if (res.data?.password) {
          setPasswordPrompt({
            username: res.data.username,
            password: res.data.password,
            title: intl.formatMessage({
              id: "pages.system.user.resetPwdSuccess",
              defaultMessage: "密码已重置",
            }),
            description: intl.formatMessage({
              id: "pages.system.user.resetPwdCredentialTip",
              defaultMessage: "新密码已生成，请保存以下登录信息。",
            }),
          });
          setPasswordOpen(true);
        }
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    }
  };

  /** 直属上级下拉：编辑时剔除自己 */
  const leaderOptions = useMemo(
    () =>
      allUsers
        .filter((u) => !editing || u.id !== editing.id)
        .map((u) => ({
          value: u.id,
          label: `${u.displayName} (${u.username})`,
        })),
    [allUsers, editing]
  );

  /** 导出用户（后端生成 xlsx，列与导入模板一致） */
  const handleExport = async () => {
    try {
      const blob = await exportUsers();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `users-${dayjs().format("YYYYMMDD")}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: "pages.system.user.exportSuccess",
          defaultMessage: "导出成功",
        })
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const columns: ProColumns<Sys.User>[] = [
    {
      title: "ID",
      dataIndex: "id",
      width: 60,
      search: false,
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.username",
        defaultMessage: "用户名",
      }),
      dataIndex: "username",
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.displayName",
        defaultMessage: "姓名",
      }),
      dataIndex: "displayName",
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.email",
        defaultMessage: "邮箱",
      }),
      dataIndex: "email",
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.dept",
        defaultMessage: "所属部门",
      }),
      dataIndex: "deptId",
      // 部门取「默认岗位」的部门，只读：要改部门请到分配岗位里调整默认岗位
      search: false,
      render: (_, record) =>
        record.deptName ? (
          record.deptName
        ) : (
          <span style={{ color: "#999" }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.leader",
        defaultMessage: "直属上级",
      }),
      dataIndex: "leaderId",
      valueType: "select",
      fieldProps: { options: leaderOptions, showSearch: true },
      render: (_, record) =>
        record.leaderName ? (
          record.leaderName
        ) : (
          <span style={{ color: "#999" }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.post",
        defaultMessage: "岗位",
      }),
      dataIndex: "postNames",
      search: false,
      render: (_, record) =>
        record.postNames ? (
          record.postNames
        ) : (
          <span style={{ color: "#999" }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.user.extraRole",
        defaultMessage: "额外角色",
      }),
      dataIndex: "extraRoleNames",
      search: false,
      render: (_, record) =>
        record.extraRoleNames ? (
          record.extraRoleNames
        ) : (
          <span style={{ color: "#999" }}>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.common.status",
        defaultMessage: "状态",
      }),
      dataIndex: "status",
      valueType: "select",
      valueEnum: {
          1: {
          text: intl.formatMessage({
            id: "pages.system.common.enabled",
            defaultMessage: "启用",
          }),
          status: "Success",
        },
        0: {
          text: intl.formatMessage({
            id: "pages.system.common.disabled",
            defaultMessage: "禁用",
          }),
          status: "Default",
        },
      },
      render: (_, record) =>
        record.status === 1 ? (
          <Tag color="green">
            {intl.formatMessage({
              id: "pages.system.common.enabled",
              defaultMessage: "启用",
            })}
          </Tag>
        ) : (
          <Tag color="default">
            {intl.formatMessage({
              id: "pages.system.common.disabled",
              defaultMessage: "禁用",
            })}
          </Tag>
        ),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.common.createTime",
        defaultMessage: "创建时间",
      }),
      dataIndex: "createTime",
      valueType: "dateTime",
      search: false,
      width: 170,
      render: (_, record) => formatDateTime(record.createTime),
    },
    {
      title: intl.formatMessage({
        id: "pages.system.common.actions",
        defaultMessage: "操作",
      }),
      valueType: "option",
      width: 160,
      render: (_, record) => [
        <Access key="edit" accessible={access.canUserBtnUpdate}>
          <a
            onClick={() => {
              setEditing(record);
              setEditOpen(true);
            }}
          >
            {intl.formatMessage({
              id: "pages.system.common.edit",
              defaultMessage: "编辑",
            })}
          </a>
        </Access>,
        <UserMoreActions
          key="more"
          user={record}
          onBindPost={(u) => {
            setPostTarget(u);
            setPostOpen(true);
          }}
          onBindExtraRole={(u) => {
            setExtraRoleTarget(u);
            setExtraRoleOpen(true);
          }}
          onResetPassword={handleResetPassword}
          onUnbindMfa={setUnbindMfaTarget}
        />,
      ],
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.system.user" defaultMessage="用户管理" />
        ),
      }}
    >
      <ProTable<Sys.User>
        headerTitle={intl.formatMessage({
          id: "pages.system.user.title",
          defaultMessage: "用户列表",
        })}
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: "auto" }}
        columns={columns}
        request={async (params) => {
          const res = await listUsers({
            page: params.current,
            size: params.pageSize,
            username: params.username,
            displayName: params.displayName,
            email: params.email,
            status:
              params.status === undefined ? undefined : Number(params.status),
            leaderId:
              params.leaderId === undefined || params.leaderId === ""
                ? undefined
                : Number(params.leaderId),
          });
          return {
            data: res.data?.list ?? [],
            success: res.success,
            total: res.data?.total ?? 0,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        toolBarRender={() => [
          <Access key="add" accessible={access.canUserBtnCreate}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              {intl.formatMessage({
                id: "pages.system.user.createUser",
                defaultMessage: "新建用户",
              })}
            </Button>
          </Access>,
          <Access key="import" accessible={access.canUserBtnImport}>
            <Button
              icon={<UploadOutlined />}
              onClick={() => setImportOpen(true)}
            >
              {intl.formatMessage({
                id: "pages.system.user.import",
                defaultMessage: "导入",
              })}
            </Button>
          </Access>,
          <Access key="export" accessible={access.canUserBtnExport}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              {intl.formatMessage({
                id: "pages.system.user.export",
                defaultMessage: "导出",
              })}
            </Button>
          </Access>,
        ]}
      />

      <ModalForm<Sys.User>
        title={intl.formatMessage({
          id: "pages.system.user.createUser",
          defaultMessage: "新建用户",
        })}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          const res = await createUser({
            username: values.username as string,
            displayName: values.displayName as string,
            email: values.email as string | undefined,
            leaderId: values.leaderId ? Number(values.leaderId) : null,
            status: values.status ?? 1,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: "pages.system.common.createSuccess",
                defaultMessage: "创建成功",
              })
            );
            if (res.data?.password) {
              setPasswordPrompt({
                username: res.data.username,
                password: res.data.password,
                title: intl.formatMessage({
                  id: "pages.system.user.createSuccessTitle",
                  defaultMessage: "用户创建成功",
                }),
                description: intl.formatMessage({
                  id: "pages.system.user.createCredentialTip",
                  defaultMessage: "初始密码已生成，请保存以下登录信息。",
                }),
              });
              setPasswordOpen(true);
            }
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        <ProFormText
          name="username"
          label={intl.formatMessage({
            id: "pages.system.user.username",
            defaultMessage: "用户名",
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="displayName"
          label={intl.formatMessage({
            id: "pages.system.user.displayName",
            defaultMessage: "姓名",
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="email"
          label={intl.formatMessage({
            id: "pages.system.user.email",
            defaultMessage: "邮箱",
          })}
          rules={[{ type: "email", required: true }]}
        />
        <ProFormSelect
          name="leaderId"
          label={intl.formatMessage({
            id: "pages.system.user.leader",
            defaultMessage: "直属上级",
          })}
          options={leaderOptions}
          fieldProps={{ showSearch: true }}
        />
        <ProFormSelect
          name="status"
          label={intl.formatMessage({
            id: "pages.system.common.status",
            defaultMessage: "状态",
          })}
          options={[
            {
              value: 1,
              label: intl.formatMessage({
                id: "pages.system.common.enabled",
                defaultMessage: "启用",
              }),
            },
            {
              value: 0,
              label: intl.formatMessage({
                id: "pages.system.common.disabled",
                defaultMessage: "禁用",
              }),
            },
          ]}
          initialValue={1}
        />
      </ModalForm>

      <ModalForm<Sys.User>
        title={intl.formatMessage({
          id: "pages.system.user.editUser",
          defaultMessage: "编辑用户",
        })}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditing(undefined);
        }}
        initialValues={editing}
        modalProps={{ destroyOnHidden: true }}
        onFinish={async (values) => {
          if (!editing) return false;
          const res = await updateUser(editing.id, {
            username: values.username,
            displayName: values.displayName,
            email: values.email,
            leaderId: values.leaderId ? Number(values.leaderId) : null,
            status: values.status,
          });
          if (res?.success) {
            message.success(
              intl.formatMessage({
                id: "pages.system.common.updateSuccess",
                defaultMessage: "更新成功",
              })
            );
            actionRef.current?.reload();
            return true;
          }
          return false;
        }}
      >
        <ProFormText
          name="username"
          label={intl.formatMessage({
            id: "pages.system.user.username",
            defaultMessage: "用户名",
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="displayName"
          label={intl.formatMessage({
            id: "pages.system.user.displayName",
            defaultMessage: "姓名",
          })}
          rules={[{ required: true }]}
        />
        <ProFormText
          name="email"
          label={intl.formatMessage({
            id: "pages.system.user.email",
            defaultMessage: "邮箱",
          })}
          rules={[{ type: "email", required: true }]}
        />
        <ProFormSelect
          name="leaderId"
          label={intl.formatMessage({
            id: "pages.system.user.leader",
            defaultMessage: "直属上级",
          })}
          options={leaderOptions}
          fieldProps={{ showSearch: true }}
        />
        <ProFormSelect
          name="status"
          label={intl.formatMessage({
            id: "pages.system.common.status",
            defaultMessage: "状态",
          })}
          options={[
            {
              value: 1,
              label: intl.formatMessage({
                id: "pages.system.common.enabled",
                defaultMessage: "启用",
              }),
            },
            {
              value: 0,
              label: intl.formatMessage({
                id: "pages.system.common.disabled",
                defaultMessage: "禁用",
              }),
            },
          ]}
        />
      </ModalForm>

      <UserPostDrawer
        open={postOpen}
        onClose={() => setPostOpen(false)}
        user={postTarget}
      />

      <UserExtraRoleDrawer
        open={extraRoleOpen}
        onClose={() => setExtraRoleOpen(false)}
        user={extraRoleTarget}
      />

      <ImportExcelModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={() => actionRef.current?.reload()}
        title={intl.formatMessage({
          id: "pages.system.user.importTitle",
          defaultMessage: "批量导入用户",
        })}
        templateFileName="users-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: "pages.system.user.username",
          defaultMessage: "用户名",
        })}
        formatHint={intl.formatMessage({
          id: "pages.system.user.importFormatHint",
          defaultMessage:
            "列顺序：用户名 | 姓名 | 邮箱 | 所属部门编码 | 岗位编码 | 直属上级用户名 | 状态。用户名全局唯一；所属部门编码必填，岗位编码、直属上级用户名留空表示没有，填了则必须是已存在的编码；岗位可填多个，逗号分隔。状态填 启用 / 禁用。",
        })}
        upload={importUsers}
        downloadTemplate={downloadUserImportTemplate}
      />
      {unbindMfaTarget ? (
        <AdminUnbindMfaModal
          open
          user={unbindMfaTarget}
          onClose={() => setUnbindMfaTarget(undefined)}
          onSuccess={() => actionRef.current?.reload()}
        />
      ) : null}

      <PasswordResultModal
        open={passwordOpen}
        title={passwordPrompt?.title}
        description={passwordPrompt?.description}
        result={passwordPrompt}
        onClose={() => setPasswordOpen(false)}
      />
    </PageContainer>
  );
};

export default User;
