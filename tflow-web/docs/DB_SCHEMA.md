# 数据库表结构设计

## 目录

- [数据库表结构设计](#数据库表结构设计)
  - [目录](#目录)
  - [1. `sys_user` — 用户表](#1-sys_user--用户表)
  - [2. `sys_role` — 角色表](#2-sys_role--角色表)
  - [3. `sys_biz_group` — 业务组表](#3-sys_biz_group--业务组表)
  - [4. `sys_biz_function` — 业务功能表](#4-sys_biz_function--业务功能表)
  - [5. `sys_client` — 客户端表](#5-sys_client--客户端表)
  - [6. `sys_permission` — 权限表](#6-sys_permission--权限表)
  - [7. `sys_role_permission` — 角色权限绑定表](#7-sys_role_permission--角色权限绑定表)
  - [8. `sys_authorization` — 用户授权表](#8-sys_authorization--用户授权表)
  - [9. `sys_user_permission_snapshot` — 用户权限快照表](#9-sys_user_permission_snapshot--用户权限快照表)

---

## 1. `sys_user` — 用户表

> 字段对齐 [`API.md` §2](./API.md#2-用户管理-apiuser)（`User` 实体）。

| 字段          | 类型           | 必填 | 默认             | 说明                              |
| ------------- | -------------- | ---- | ---------------- | --------------------------------- |
| `id`          | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                              |
| `username`    | `VARCHAR(64)`  | 是   | —                | 用户名（业务唯一）                |
| `password`    | `VARCHAR(255)` | 是   | —                | 密码（`{bcrypt}$2a$10$...` 前缀） |
| `email`       | `VARCHAR(128)` | 是   | —                | 邮箱（业务唯一）                  |
| `phone`       | `VARCHAR(32)`  | 否   | —                | 手机号                            |
| `status`      | `TINYINT`      | 是   | —                | `0` 禁用 / `1` 启用               |
| `create_by`   | `BIGINT`       | 是   | —                | 创建人 ID                         |
| `update_by`   | `BIGINT`       | 是   | —                | 更新人 ID                         |
| `create_time` | `DATETIME`     | 是   | —                | 创建时间                          |
| `update_time` | `DATETIME`     | 是   | —                | 更新时间                          |

索引：

- `PRIMARY KEY (id)`
- `uk_username` UNIQUE (`username`)
- `uk_email` UNIQUE (`email`)
- `idx_status` (`status`)

DDL（参考）：

```sql
CREATE TABLE sys_user (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    username    VARCHAR(64)  NOT NULL                COMMENT '用户名',
    password    VARCHAR(255) NOT NULL                COMMENT '密码（{bcrypt} 前缀）',
    email       VARCHAR(128) NOT NULL                COMMENT '邮箱',
    phone       VARCHAR(32)                          COMMENT '手机号',
    status      TINYINT      NOT NULL                COMMENT '状态：0=禁用，1=启用',
    create_by   BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by   BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time DATETIME     NOT NULL                COMMENT '创建时间',
    update_time DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_username (username),
    UNIQUE KEY uk_email    (email),
    KEY        idx_status  (status)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='用户表';
```

> 备注：`create_by_name` / `update_by_name` 不在本表存储，由响应时 JOIN `sys_user` 计算。
> `password` 字段沿用 Spring Security `DelegatingPasswordEncoder` 习惯，存储值带 `{bcrypt}` 前缀以支持算法演进。

---

## 2. `sys_role` — 角色表

> 字段对齐 [`API.md` §3](./API.md#3-角色管理-apirole)（`Role` 实体）。

| 字段          | 类型           | 必填 | 默认             | 说明                                   |
| ------------- | -------------- | ---- | ---------------- | -------------------------------------- |
| `id`          | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                                   |
| `role_code`   | `VARCHAR(64)`  | 是   | —                | 角色编码（业务唯一），如 `super_admin` |
| `role_name`   | `VARCHAR(128)` | 是   | —                | 角色名称                               |
| `description` | `VARCHAR(255)` | 否   | —                | 描述                                   |
| `status`      | `TINYINT`      | 是   | —                | `0` 禁用 / `1` 启用                    |
| `create_by`   | `BIGINT`       | 是   | —                | 创建人 ID                              |
| `update_by`   | `BIGINT`       | 是   | —                | 更新人 ID                              |
| `create_time` | `DATETIME`     | 是   | —                | 创建时间                               |
| `update_time` | `DATETIME`     | 是   | —                | 更新时间                               |

索引：`PRIMARY KEY (id)`、`uk_role_code` UNIQUE (`role_code`)、`idx_status` (`status`)。

DDL（参考）：

```sql
CREATE TABLE sys_role (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    role_code   VARCHAR(64)  NOT NULL                COMMENT '角色编码',
    role_name   VARCHAR(128) NOT NULL                COMMENT '角色名称',
    description VARCHAR(255)                         COMMENT '描述',
    status      TINYINT      NOT NULL                COMMENT '状态：0=禁用，1=启用',
    create_by   BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by   BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time DATETIME     NOT NULL                COMMENT '创建时间',
    update_time DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_code (role_code),
    KEY        idx_status  (status)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='角色表';
```

---

## 3. `sys_biz_group` — 业务组表

> 字段对齐 [`API.md` §4](./API.md#4-业务组管理-apibiz-group)（`BizGroupItem` 实体）。
> 表名沿用旧实现 `biz_group`，外层统一加 `sys_` 前缀；字段名沿用旧表。

| 字段          | 类型           | 必填 | 默认             | 说明             |
| ------------- | -------------- | ---- | ---------------- | ---------------- |
| `id`          | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键             |
| `group_code`  | `VARCHAR(64)`  | 是   | —                | 编码（业务唯一） |
| `group_name`  | `VARCHAR(128)` | 是   | —                | 业务组名称       |
| `create_by`   | `BIGINT`       | 是   | —                | 创建人 ID        |
| `update_by`   | `BIGINT`       | 是   | —                | 更新人 ID        |
| `create_time` | `DATETIME`     | 是   | —                | 创建时间         |
| `update_time` | `DATETIME`     | 是   | —                | 更新时间         |

索引：`PRIMARY KEY (id)`、`uk_group_code` UNIQUE (`group_code`)、`idx_group_name` (`group_name`)。

DDL（参考）：

```sql
CREATE TABLE sys_biz_group (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    group_code  VARCHAR(64)  NOT NULL                COMMENT '编码',
    group_name  VARCHAR(128) NOT NULL                COMMENT '业务组名称',
    create_by   BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by   BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time DATETIME     NOT NULL                COMMENT '创建时间',
    update_time DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_group_code (group_code),
    KEY        idx_group_name (group_name)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='业务组表';
```

> 业务组不维护启用/禁用状态——通过删除或重命名来实现"下线"语义，故省略 `status` 字段。

---

## 4. `sys_biz_function` — 业务功能表

> 字段对齐 [`API.md` §5](./API.md#5-业务功能管理-apibiz-function)（`BizFunctionItem` 实体）。
> 表名沿用旧实现 `biz_function`，外层统一加 `sys_` 前缀；字段名沿用旧表。

| 字段           | 类型           | 必填 | 默认             | 说明                              |
| -------------- | -------------- | ---- | ---------------- | --------------------------------- |
| `id`           | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                              |
| `biz_group_id` | `BIGINT`       | 是   | —                | 所属业务组 ID → `sys_biz_group.id` |
| `function_code` | `VARCHAR(64)` | 是   | —                | 编码                              |
| `function_name` | `VARCHAR(128)` | 是  | —                | 功能名称                          |
| `create_by`    | `BIGINT`       | 是   | —                | 创建人 ID                         |
| `update_by`    | `BIGINT`       | 是   | —                | 更新人 ID                         |
| `create_time`  | `DATETIME`     | 是   | —                | 创建时间                          |
| `update_time`  | `DATETIME`     | 是   | —                | 更新时间                          |

索引：

- `PRIMARY KEY (id)`
- `uk_group_function` UNIQUE (`biz_group_id`, `function_code`) — 同一业务组下编码唯一
- `idx_biz_group_id` (`biz_group_id`)

DDL（参考）：

```sql
CREATE TABLE sys_biz_function (
    id            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    biz_group_id  BIGINT       NOT NULL                COMMENT '所属业务组 ID',
    function_code VARCHAR(64)  NOT NULL                COMMENT '编码',
    function_name VARCHAR(128) NOT NULL                COMMENT '功能名称',
    create_by     BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by     BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time   DATETIME     NOT NULL                COMMENT '创建时间',
    update_time   DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_group_function (biz_group_id, function_code),
    KEY        idx_biz_group_id  (biz_group_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='业务功能表';
```

> 业务功能不维护启用/禁用状态——通过删除或重命名来实现"下线"语义，故省略 `status` 字段。

---

## 5. `sys_client` — 客户端表

> 字段对齐 [`API.md` §9](./API.md#9-客户端管理-apiclient)（`Client` 实体）。

| 字段                     | 类型           | 必填 | 默认             | 说明                                               |
| ------------------------ | -------------- | ---- | ---------------- | -------------------------------------------------- |
| `id`                     | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                                               |
| `client_id`              | `VARCHAR(64)`  | 是   | —                | 客户端唯一标识（OAuth2 `client_id`），如 `web-app` |
| `client_secret`          | `VARCHAR(255)` | 否   | —                | 客户端密钥（`{bcrypt}$2a$10$...` 前缀）            |
| `authorized_grant_types` | `VARCHAR(256)` | 是   | —                | 逗号分隔的 OAuth2 grant types                      |
| `redirect_uri`           | `VARCHAR(512)` | 否   | —                | 回调地址                                           |
| `access_token_validity`  | `INT`          | 否   | —                | access_token 有效期（秒）                          |
| `refresh_token_validity` | `INT`          | 否   | —                | refresh_token 有效期（秒）                         |
| `description`            | `VARCHAR(255)` | 否   | —                | 描述                                               |
| `status`                 | `TINYINT`      | 是   | —                | `0` 禁用 / `1` 启用                                |
| `create_by`              | `BIGINT`       | 是   | —                | 创建人 ID                                          |
| `update_by`              | `BIGINT`       | 是   | —                | 更新人 ID                                          |
| `create_time`            | `DATETIME`     | 是   | —                | 创建时间                                           |
| `update_time`            | `DATETIME`     | 是   | —                | 更新时间                                           |

索引：`PRIMARY KEY (id)`、`uk_client_id` UNIQUE (`client_id`)、`idx_status` (`status`)。

DDL（参考）：

```sql
CREATE TABLE sys_client (
    id                      BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    client_id               VARCHAR(64)  NOT NULL                COMMENT '客户端唯一标识',
    client_secret           VARCHAR(255)                         COMMENT '客户端密钥（{bcrypt} 前缀）',
    authorized_grant_types  VARCHAR(256) NOT NULL                COMMENT 'OAuth2 grant types，逗号分隔',
    redirect_uri            VARCHAR(512)                         COMMENT '回调地址',
    access_token_validity   INT                                   COMMENT 'access_token 有效期（秒）',
    refresh_token_validity  INT                                   COMMENT 'refresh_token 有效期（秒）',
    description             VARCHAR(255)                         COMMENT '描述',
    status                  TINYINT      NOT NULL                COMMENT '状态：0=禁用，1=启用',
    create_by               BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by               BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time             DATETIME     NOT NULL                COMMENT '创建时间',
    update_time             DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_client_id (client_id),
    KEY        idx_status   (status)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='OAuth2 客户端表';
```

> 备注：`sys_permission.client_id` 是 `BIGINT`，指向本表 `id`，不是 OAuth2 `client_id` 字符串。

---

## 6. `sys_permission` — 权限表

> 字段对齐 [`API.md` §6](./API.md#6-权限管理-apipermission)（`Permission` 实体）。
> 字段命名沿用旧实现 `tjava-auth-db`，新增 `description` 字段；保留树形（`parent_id` / `path` / `sort`）支持。

| 字段              | 类型           | 必填 | 默认             | 说明                                                  |
| ----------------- | -------------- | ---- | ---------------- | ----------------------------------------------------- |
| `id`              | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                                                  |
| `client_id`       | `BIGINT`       | 是   | —                | 所属客户端 ID → `sys_client.id`                       |
| `biz_function_id` | `BIGINT`       | 是   | —                | 所属业务功能 ID → `sys_biz_function.id`               |
| `permission_code` | `VARCHAR(128)` | 是   | —                | 权限编码（业务唯一），如 `user:read`                  |
| `permission_name` | `VARCHAR(128)` | 是   | —                | 权限名称                                              |
| `resource_type`   | `VARCHAR(32)`  | 是   | —                | `menu` / `button` / `api` / `data`                    |
| `parent_id`       | `BIGINT`       | 是   | `0`              | 父权限 ID（`0` 表示根）                               |
| `path`            | `VARCHAR(255)` | 否   | —                | 菜单/接口路径                                         |
| `sort`            | `INT`          | 是   | `0`              | 排序值                                                |
| `description`     | `VARCHAR(255)` | 否   | —                | 描述                                                  |
| `status`          | `TINYINT`      | 是   | —                | `0` 禁用 / `1` 启用                                   |
| `create_by`       | `BIGINT`       | 是   | —                | 创建人 ID                                             |
| `update_by`       | `BIGINT`       | 是   | —                | 更新人 ID                                             |
| `create_time`     | `DATETIME`     | 是   | —                | 创建时间                                              |
| `update_time`     | `DATETIME`     | 是   | —                | 更新时间                                              |

索引：

- `PRIMARY KEY (id)`
- `uk_client_permission` UNIQUE (`client_id`, `permission_code`) — 同一客户端下编码唯一
- `idx_client_id` (`client_id`)
- `idx_biz_function_id` (`biz_function_id`)
- `idx_parent_id` (`parent_id`)
- `idx_resource_type` (`resource_type`)
- `idx_status` (`status`)

DDL（参考）：

```sql
CREATE TABLE sys_permission (
    id              BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    client_id       BIGINT       NOT NULL                COMMENT '所属客户端 ID',
    biz_function_id BIGINT       NOT NULL                COMMENT '所属业务功能 ID',
    permission_code VARCHAR(128) NOT NULL                COMMENT '权限编码',
    permission_name VARCHAR(128) NOT NULL                COMMENT '权限名称',
    resource_type   VARCHAR(32)  NOT NULL                COMMENT '类型：menu / button / api / data',
    parent_id       BIGINT       NOT NULL DEFAULT 0      COMMENT '父权限 ID，0 表示根',
    path            VARCHAR(255)                         COMMENT '菜单/接口路径',
    sort            INT          NOT NULL DEFAULT 0      COMMENT '排序值',
    description     VARCHAR(255)                         COMMENT '描述',
    status          TINYINT      NOT NULL                COMMENT '状态：0=禁用，1=启用',
    create_by       BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by       BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time     DATETIME     NOT NULL                COMMENT '创建时间',
    update_time     DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_client_permission (client_id, permission_code),
    KEY        idx_client_id       (client_id),
    KEY        idx_biz_function_id (biz_function_id),
    KEY        idx_parent_id       (parent_id),
    KEY        idx_resource_type   (resource_type),
    KEY        idx_status          (status)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='权限表';
```

> 接口返回的 `clientName` / `bizFunctionName` 由响应时 JOIN `sys_client` / `sys_biz_function` 动态拼装，**不在本表冗余**。

---

## 7. `sys_role_permission` — 角色权限绑定表

> 字段对齐 [`API.md` §7](./API.md#7-角色权限绑定-apirole-permission)（`BoundPermission` 实体）。

| 字段            | 类型       | 必填 | 默认             | 说明                          |
| --------------- | ---------- | ---- | ---------------- | ----------------------------- |
| `id`            | `BIGINT`   | 是   | `AUTO_INCREMENT` | 主键                          |
| `role_id`       | `BIGINT`   | 是   | —                | 角色 ID → `sys_role.id`       |
| `permission_id` | `BIGINT`   | 是   | —                | 权限 ID → `sys_permission.id` |
| `create_by`     | `BIGINT`   | 是   | —                | 创建人 ID                     |
| `create_time`   | `DATETIME` | 是   | —                | 创建时间                      |

索引：

- `PRIMARY KEY (id)`
- `uk_role_permission` UNIQUE (`role_id`, `permission_id`) — 同一角色不能重复绑同一权限
- `idx_role_id` (`role_id`)
- `idx_permission_id` (`permission_id`)

DDL（参考）：

```sql
CREATE TABLE sys_role_permission (
    id            BIGINT   NOT NULL AUTO_INCREMENT COMMENT '主键',
    role_id       BIGINT   NOT NULL                COMMENT '角色 ID',
    permission_id BIGINT   NOT NULL                COMMENT '权限 ID',
    create_by     BIGINT   NOT NULL                COMMENT '创建人 ID',
    create_time   DATETIME NOT NULL                COMMENT '创建时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_permission (role_id, permission_id),
    KEY        idx_role_id       (role_id),
    KEY        idx_permission_id (permission_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='角色权限绑定表';
```

> 绑定关系不可变（创建后只能删除重建），所以**省略 `update_by` / `update_time`**。
> 写入语义：覆盖式保存（[`API.md` §7.2](./API.md#72-保存角色权限绑定覆盖式)）—— 先 `DELETE WHERE role_id = ?`，再批量 `INSERT`，避免反复去重。

---

## 8. `sys_authorization` — 用户授权表

> 字段对齐 [`API.md` §8](./API.md#8-授权管理-apiauthorization)（`AuthorizationItem` 实体）。
> 主键外键沿用业务实体名 `user_id` / `role_id` 以便阅读。

| 字段          | 类型           | 必填 | 默认             | 说明                    |
| ------------- | -------------- | ---- | ---------------- | ----------------------- |
| `id`          | `BIGINT`       | 是   | `AUTO_INCREMENT` | 主键                    |
| `user_id`     | `BIGINT`       | 是   | —                | 用户 ID → `sys_user.id` |
| `role_id`     | `BIGINT`       | 是   | —                | 角色 ID → `sys_role.id` |
| `remark`      | `VARCHAR(255)` | 否   | —                | 备注                    |
| `granted_by`  | `BIGINT`       | 否   | —                | 授权人 ID               |
| `granted_at`  | `DATETIME`     | 否   | —                | 授权时间                |
| `create_by`   | `BIGINT`       | 是   | —                | 创建人 ID               |
| `update_by`   | `BIGINT`       | 是   | —                | 更新人 ID               |
| `create_time` | `DATETIME`     | 是   | —                | 创建时间                |
| `update_time` | `DATETIME`     | 是   | —                | 更新时间                |

索引：

- `PRIMARY KEY (id)`
- `uk_user_role` UNIQUE (`user_id`, `role_id`) — 实现"同一用户+角色不重复授权"
- `idx_user_id` (`user_id`) — 查询某用户的授权
- `idx_role_id` (`role_id`) — 查询持有某角色的用户

DDL（参考）：

```sql
CREATE TABLE sys_authorization (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    user_id     BIGINT       NOT NULL                COMMENT '用户 ID',
    role_id     BIGINT       NOT NULL                COMMENT '角色 ID',
    remark      VARCHAR(255)                         COMMENT '备注',
    granted_by  BIGINT                               COMMENT '授权人 ID',
    granted_at  DATETIME                             COMMENT '授权时间',
    create_by   BIGINT       NOT NULL                COMMENT '创建人 ID',
    update_by   BIGINT       NOT NULL                COMMENT '更新人 ID',
    create_time DATETIME     NOT NULL                COMMENT '创建时间',
    update_time DATETIME     NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_role (user_id, role_id),
    KEY        idx_user_id (user_id),
    KEY        idx_role_id (role_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='用户授权表';
```

> 接口返回的 `username` / `email` / `roleCode` / `policyCode` 由响应时 JOIN `sys_user` / `sys_role` 动态拼装，**不在本表冗余**。
> `granted_by` / `granted_at` 是审计字段，保留在表中记录历史授权人/时间。

---

## 9. `sys_user_permission_snapshot` — 用户权限快照表

> 字段对齐 `tjava-auth-db` 旧实现的 `sys_user_permission_snapshot`。
> 用户权限码集合的物化缓存，避免每次权限校验都做多次 JOIN。

| 字段             | 类型        | 必填 | 默认             | 说明                                              |
| ---------------- | ----------- | ---- | ---------------- | ------------------------------------------------- |
| `id`             | `BIGINT`    | 是   | `AUTO_INCREMENT` | 主键                                              |
| `user_id`        | `BIGINT`    | 是   | —                | 用户 ID → `sys_user.id`                           |
| `permission_ids` | `LONGTEXT`  | 是   | —                | 权限 ID JSON 数组，例如 `'[1,2,3]'`               |
| `role_ids`       | `LONGTEXT`  | 是   | —                | 角色 ID JSON 数组，例如 `'[1,2]'`                 |
| `create_time`    | `DATETIME`  | 是   | —                | 创建时间                                          |
| `update_time`    | `DATETIME`  | 是   | —                | 更新时间                                          |

索引：`PRIMARY KEY (id)`、`uk_user_id` UNIQUE (`user_id`)。

DDL（参考）：

```sql
CREATE TABLE sys_user_permission_snapshot (
    id             BIGINT    NOT NULL AUTO_INCREMENT COMMENT '主键',
    user_id        BIGINT    NOT NULL                COMMENT '用户 ID',
    permission_ids LONGTEXT  NOT NULL                COMMENT '权限 ID JSON 数组',
    role_ids       LONGTEXT  NOT NULL                COMMENT '角色 ID JSON 数组',
    create_time    DATETIME  NOT NULL                COMMENT '创建时间',
    update_time    DATETIME  NOT NULL                COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_id (user_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT ='用户权限快照表';
```

> 重建时机：`sys_authorization` / `sys_role_permission` 变更后由服务层同步刷新（或后续改为 MQ 异步刷新）。
> 读路径：权限校验时直接读取本表 `permission_ids` JSON 解析，避免 JOIN 多表。
