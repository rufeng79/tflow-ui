import {
  ApartmentOutlined,
  DownloadOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  PageContainer,
  ProForm,
  ProFormDigit,
  ProFormRadio,
  ProFormText,
  ProFormTextArea,
  ProFormTreeSelect,
} from "@ant-design/pro-components";
import { FormattedMessage, useAccess, useIntl } from "@umijs/max";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Input,
  Popover,
  Space,
  Tabs,
  Tree,
} from "antd";
import dayjs from "dayjs";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  createDept,
  deleteDept,
  downloadDeptImportTemplate,
  exportDepts,
  importDepts,
  listDeptTree,
  updateDept,
} from "@/services/system/depts";
import ImportExcelModal from "../components/ImportExcelModal";
import {
  collectDeptIds,
  excludeDeptSubtree,
  toDeptTreeOptions,
} from "../utils";

/** antd Tree 需要的树结构 */
type TreeNodeData = {
  key: number;
  title: string;
  children?: TreeNodeData[];
};

/** 上级部门下拉的候选项 */
type DeptOption = { value: number; label: string; children?: any[] };

/** 在树里按关键字过滤：命中节点及其祖先保留 */
const filterDeptTree = (
  nodes: Sys.DeptNode[],
  keyword: string
): Sys.DeptNode[] => {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return nodes;
  const walk = (list: Sys.DeptNode[]): Sys.DeptNode[] =>
    list
      .map((n) => {
        const children = walk(n.children ?? []);
        const hit =
          n.deptName.toLowerCase().includes(kw) ||
          n.deptCode.toLowerCase().includes(kw);
        if (!hit && children.length === 0) return null;
        return { ...n, children };
      })
      .filter(Boolean) as Sys.DeptNode[];
  return walk(nodes);
};

/** 收集树中所有节点的 id */
const allDeptIds = (nodes: Sys.DeptNode[]): number[] =>
  nodes.flatMap((n) => [n.id, ...allDeptIds(n.children ?? [])]);

/** 部门树 → antd Tree 的树数据 */
const toTreeData = (nodes: Sys.DeptNode[]): TreeNodeData[] =>
  nodes.map((n) => ({
    key: n.id,
    title: n.deptName,
    children: n.children?.length ? toTreeData(n.children) : undefined,
  }));

/** 按 id 在树里找部门 */
const findDeptById = (
  nodes: Sys.DeptNode[],
  id: number
): Sys.Dept | undefined => {
  for (const n of nodes) {
    if (n.id == id) {
      const { children, ...dept } = n;
      return dept;
    }
    const hit = findDeptById(n.children ?? [], id);
    if (hit) return hit;
  }
  return undefined;
};

/** 基本信息表单 */
const DeptInfoForm: React.FC<{
  /** 当前查看的部门，新建时为空 */
  dept?: Sys.Dept;
  /** 是否处于新建状态 */
  creating: boolean;
  /** 新建时的上级部门 id */
  createParentId: number;
  /** 上级部门候选项 */
  parentOptions: DeptOption[];
  /** 是否允许提交（新建看 create 权限，编辑看 update 权限） */
  canSubmit: boolean;
  /** 是否允许删除 */
  canDelete: boolean;
  onSubmit: (values: Record<string, any>) => Promise<boolean>;
  onDelete: () => void;
}> = ({
  dept,
  creating,
  createParentId,
  parentOptions,
  canSubmit,
  canDelete,
  onSubmit,
  onDelete,
}) => {
  const intl = useIntl();

  return (
    <ProForm
      layout="horizontal"
      labelCol={{ flex: "0 0 110px" }}
      wrapperCol={{ flex: 1 }}
      // 没有提交权限时表单只读，避免「能改但存不了」
      readonly={!canSubmit}
      initialValues={
        creating
          ? {
              parentId: createParentId,
              // 顶级机构默认「公司」，挂在别人下面默认「部门」
              deptType: createParentId ? "dept" : "company",
              sort: 0,
            }
          : dept
          ? { ...dept, parentId: dept.parentId ?? 0 }
          : {}
      }
      submitter={{
        searchConfig: {
          submitText: intl.formatMessage({
            id: "pages.system.dept.save",
            defaultMessage: "保存",
          }),
          resetText: intl.formatMessage({
            id: "pages.system.dept.reset",
            defaultMessage: "重置",
          }),
        },
        render: (_props, dom) => (
          <Space>
            {canSubmit ? dom : null}
            {dept && !creating && canDelete ? (
              <Button danger onClick={onDelete}>
                {intl.formatMessage({
                  id: "pages.system.common.delete",
                  defaultMessage: "删除",
                })}
              </Button>
            ) : null}
          </Space>
        ),
      }}
      onFinish={onSubmit}
    >
      <ProFormText
        name="deptName"
        label={intl.formatMessage({
          id: "pages.system.dept.orgName",
          defaultMessage: "机构名称",
        })}
        rules={[{ required: true }]}
      />
      <ProFormText
        name="shortName"
        label={intl.formatMessage({
          id: "pages.system.dept.shortName",
          defaultMessage: "机构简称",
        })}
      />
      <ProFormTreeSelect
        name="parentId"
        label={intl.formatMessage({
          id: "pages.system.dept.parent",
          defaultMessage: "上级部门",
        })}
        fieldProps={{
          treeData: parentOptions,
          treeDefaultExpandAll: true,
          showSearch: { treeNodeFilterProp: "label" },
        }}
      />
      <ProFormText
        name="deptCode"
        label={intl.formatMessage({
          id: "pages.system.dept.orgCode",
          defaultMessage: "机构编码",
        })}
        rules={[{ required: true }]}
      />
      <ProFormRadio.Group
        name="deptType"
        label={intl.formatMessage({
          id: "pages.system.dept.orgType",
          defaultMessage: "机构类型",
        })}
        radioType="button"
        options={[
          {
            value: "company",
            label: intl.formatMessage({
              id: "pages.system.dept.typeCompany",
              defaultMessage: "公司",
            }),
          },
          {
            value: "subsidiary",
            label: intl.formatMessage({
              id: "pages.system.dept.typeSubsidiary",
              defaultMessage: "子公司",
            }),
          },
          {
            value: "dept",
            label: intl.formatMessage({
              id: "pages.system.dept.typeDept",
              defaultMessage: "部门",
            }),
          },
        ]}
      />
      <ProFormDigit
        name="sort"
        label={intl.formatMessage({
          id: "pages.system.dept.sort",
          defaultMessage: "排序",
        })}
        min={0}
      />
      <ProFormText
        name="phone"
        label={intl.formatMessage({
          id: "pages.system.dept.phone",
          defaultMessage: "电话",
        })}
      />
      <ProFormText
        name="fax"
        label={intl.formatMessage({
          id: "pages.system.dept.fax",
          defaultMessage: "传真",
        })}
      />
      <ProFormText
        name="address"
        label={intl.formatMessage({
          id: "pages.system.dept.address",
          defaultMessage: "地址",
        })}
      />
      <ProFormTextArea
        name="remark"
        label={intl.formatMessage({
          id: "pages.system.common.remark",
          defaultMessage: "备注",
        })}
        fieldProps={{ rows: 2 }}
      />
    </ProForm>
  );
};

const Dept: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { message, modal } = App.useApp();
  /** 完整部门树 */
  const [deptTree, setDeptTree] = useState<Sys.DeptNode[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<number[]>([]);
  /** 树里勾选的部门 */
  const [checkedKeys, setCheckedKeys] = useState<React.Key[]>([]);
  /** 当前查看的部门 */
  const [selected, setSelected] = useState<Sys.Dept | undefined>();
  /** 是否处于「新建」模式 */
  const [creating, setCreating] = useState(false);
  /** 新建时的上级部门 id */
  const [createParentId, setCreateParentId] = useState(0);
  /** 左侧搜索框关键字 */
  const [keyword, setKeyword] = useState("");
  /** 「批量导入部门」弹窗 */
  const [importOpen, setImportOpen] = useState(false);

  /** 加载部门树并默认全部展开 */
  const loadTree = useCallback(async () => {
    const res = await listDeptTree();
    const tree = res?.data ?? [];
    setDeptTree(tree);
    setExpandedKeys(allDeptIds(tree));
    return tree;
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  /** 搜索：命中节点的祖先要展开，否则看不到结果 */
  const handleSearch = useCallback(
    (value: string) => {
      setKeyword(value);
      setExpandedKeys(allDeptIds(filterDeptTree(deptTree, value)));
    },
    [deptTree]
  );

  /** 编辑时上级部门不能选自己和自己的下级 */
  const parentOptions = useMemo<DeptOption[]>(() => {
    const options =
      creating || !selected
        ? toDeptTreeOptions(deptTree)
        : toDeptTreeOptions(
            excludeDeptSubtree(deptTree, collectDeptIds(deptTree, selected.id))
          );
    // parentId = 0 表示顶级机构，也是一个合法的上级
    return [
      {
        value: 0,
        label: intl.formatMessage({
          id: "pages.system.dept.rootOrg",
          defaultMessage: "顶级机构",
        }),
      },
      ...options,
    ];
  }, [deptTree, selected, creating, intl]);

  const handleCreate = (asChild: boolean) => {
    if (asChild && !selected) {
      message.warning(
        intl.formatMessage({
          id: "pages.system.dept.selectFirst",
          defaultMessage: "请先在左侧选择部门",
        })
      );
      return;
    }
    setCreateParentId(asChild && selected ? selected.id : 0);
    setCreating(true);
  };

  const handleDelete = () => {
    if (!selected) return;
    modal.confirm({
      title: intl.formatMessage({
        id: "pages.system.common.deleteConfirm",
        defaultMessage: "确认删除？",
      }),
      content: selected.deptName,
      onOk: async () => {
        const res = await deleteDept(selected.id);
        if (res?.success) {
          message.success(
            intl.formatMessage({
              id: "pages.system.common.deleteSuccess",
              defaultMessage: "删除成功",
            })
          );
          setSelected(undefined);
          await loadTree();
        }
      },
    });
  };

  const handleSubmit = async (values: Record<string, any>) => {
    const payload = {
      deptName: values.deptName as string,
      deptCode: values.deptCode as string,
      shortName: values.shortName as string | undefined,
      deptType: values.deptType as
        | "company"
        | "subsidiary"
        | "dept"
        | undefined,
      phone: values.phone as string | undefined,
      fax: values.fax as string | undefined,
      address: values.address as string | undefined,
      remark: values.remark as string | undefined,
      sort: values.sort ?? 0,
      parentId: values.parentId ? Number(values.parentId) : 0,
    };
    if (creating) {
      const res = await createDept(payload);
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: "pages.system.common.createSuccess",
            defaultMessage: "创建成功",
          })
        );
        await loadTree();
        setSelected(res.data);
        setCreating(false);
        return true;
      }
      return false;
    }
    if (!selected) return false;
    const res = await updateDept(selected.id, payload);
    if (res?.success) {
      message.success(
        intl.formatMessage({
          id: "pages.system.common.updateSuccess",
          defaultMessage: "更新成功",
        })
      );
      await loadTree();
      setSelected(res.data);
      return true;
    }
    return false;
  };

  /** 导出部门树（后端生成 xlsx，列与导入模板一致） */
  const handleExport = async () => {
    try {
      const blob = await exportDepts();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `depts-${dayjs().format("YYYYMMDD")}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(
        intl.formatMessage({
          id: "pages.system.dept.exportSuccess",
          defaultMessage: "导出成功",
        })
      );
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
  };

  const filteredTree = useMemo(
    () => filterDeptTree(deptTree, keyword),
    [deptTree, keyword]
  );

  const formKey = creating
    ? `create-${createParentId}`
    : `edit-${selected?.id ?? "none"}`;

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage id="menu.system.dept" defaultMessage="部门管理" />
        ),
      }}
    >
      <div className="flex items-start gap-4">
        {/* 左：部门树 */}
        <Card size="small" className="w-[380px] shrink-0">
          <Space wrap>
            {access.canDeptBtnCreate ? (
              <>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => handleCreate(false)}
                >
                  {intl.formatMessage({
                    id: "pages.system.dept.add",
                    defaultMessage: "新增",
                  })}
                </Button>
                <Button
                  icon={<PlusOutlined />}
                  onClick={() => handleCreate(true)}
                >
                  {intl.formatMessage({
                    id: "pages.system.dept.addChild",
                    defaultMessage: "添加下级",
                  })}
                </Button>
              </>
            ) : null}
            {access.canDeptBtnImport ? (
              <Button
                icon={<UploadOutlined />}
                onClick={() => setImportOpen(true)}
              >
                {intl.formatMessage({
                  id: "pages.system.dept.import",
                  defaultMessage: "导入",
                })}
              </Button>
            ) : null}
            {access.canDeptBtnExport ? (
              <Button icon={<DownloadOutlined />} onClick={handleExport}>
                {intl.formatMessage({
                  id: "pages.system.dept.export",
                  defaultMessage: "导出",
                })}
              </Button>
            ) : null}
            <Popover
              title={intl.formatMessage({
                id: "pages.system.dept.help",
                defaultMessage: "操作说明",
              })}
              content={intl.formatMessage({
                id: "pages.system.dept.helpText",
                defaultMessage:
                  "勾选部门后上方会显示已选数量；点击部门名称查看它的基本信息、权限、职务与成员。",
              })}
            >
              <Button
                type="text"
                shape="circle"
                icon={<QuestionCircleOutlined />}
              />
            </Popover>
          </Space>

          {/* 有勾选时才提示已选数量，未勾选不占位置 */}
          {checkedKeys.length > 0 ? (
            <Alert
              className="my-3"
              type="info"
              showIcon
              title={intl.formatMessage(
                {
                  id: "pages.system.permission.selectedCount",
                  defaultMessage: "已选中 {count} 项",
                },
                { count: checkedKeys.length }
              )}
            />
          ) : null}

          <Input.Search
            style={{ marginTop: 10 }}
            allowClear
            placeholder={intl.formatMessage({
              id: "pages.system.dept.searchPlaceholder",
              defaultMessage: "按部门名称搜索",
            })}
            onSearch={handleSearch}
            onChange={(e) => handleSearch(e.target.value)}
          />

          <Tree
            style={{ marginTop: 10 }}
            checkable
            blockNode
            showIcon
            icon={() => <ApartmentOutlined />}
            treeData={toTreeData(filteredTree)}
            expandedKeys={expandedKeys}
            onExpand={(keys) => setExpandedKeys(keys as number[])}
            checkedKeys={checkedKeys as number[]}
            onCheck={(keys) => setCheckedKeys(keys as React.Key[])}
            selectedKeys={selected && !creating ? [selected.id] : []}
            onSelect={(keys) => {
              const node = findDeptById(deptTree, Number(keys[0]));
              if (!node) return;
              setSelected(node);
              setCreating(false);
            }}
          />
        </Card>

        {/* 右：部门详情 */}
        <Card size="small" className="min-w-0 flex-1">
          <Tabs
            items={[
              {
                key: "basic",
                label: intl.formatMessage({
                  id: "pages.system.dept.tabBasic",
                  defaultMessage: "基本信息",
                }),
                children:
                  !selected && !creating ? (
                    <Empty
                      description={intl.formatMessage({
                        id: "pages.system.dept.selectFirst",
                        defaultMessage: "请先在左侧选择部门",
                      })}
                    />
                  ) : (
                    <DeptInfoForm
                      key={formKey}
                      dept={selected}
                      creating={creating}
                      createParentId={createParentId}
                      parentOptions={parentOptions}
                      canSubmit={
                        creating
                          ? access.canDeptBtnCreate
                          : access.canDeptBtnUpdate
                      }
                      canDelete={access.canDeptBtnDelete}
                      onSubmit={handleSubmit}
                      onDelete={handleDelete}
                    />
                  ),
              },
            ]}
          />
        </Card>
      </div>

      <ImportExcelModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={loadTree}
        title={intl.formatMessage({
          id: "pages.system.dept.importTitle",
          defaultMessage: "批量导入部门",
        })}
        templateFileName="depts-import-template.xlsx"
        codeLabel={intl.formatMessage({
          id: "pages.system.dept.deptCode",
          defaultMessage: "部门编码",
        })}
        formatHint={intl.formatMessage({
          id: "pages.system.dept.importFormatHint",
          defaultMessage:
            "列顺序：上级部门编码 | 部门名称 | 部门编码 | 机构简称 | 机构类型 | 电话 | 传真 | 地址 | 备注 | 排序。上级部门编码留空表示顶级；部门编码全局唯一；机构类型填 公司 / 子公司 / 部门。",
        })}
        upload={importDepts}
        downloadTemplate={downloadDeptImportTemplate}
      />
    </PageContainer>
  );
};

export default Dept;
