# API 文档

> - dev : http://auth.tjava.com
> - test : http://auth.tjava.com


## 目录

- [API 文档](#api-文档)
  - [目录](#目录)
  - [0. 公共请求头](#0-公共请求头)
  - [1. 认证模块](#1-认证模块)
    - [1.1 查询当前用户](#11-查询当前用户)
    - [1.2 登录跳转](#12-登录跳转)
    - [1.3 登录](#13-登录)
    - [1.4 登出](#14-登出)
    - [1.5 扫码登录概述](#15-扫码登录概述)
      - [整体流程](#整体流程)
      - [状态机](#状态机)
      - [关键参数](#关键参数)
      - [错误约定](#错误约定)
    - [1.6 生成扫码登录 ticket](#16-生成扫码登录-ticket)
    - [1.7 轮询扫码登录状态](#17-轮询扫码登录状态)
    - [1.8 移动端扫码](#18-移动端扫码)
    - [1.9 移动端确认登录](#19-移动端确认登录)
    - [1.10 PC 用 authCode 兑换登录态](#110-pc-用-authcode-兑换登录态)
    - [1.11 Refresh Token 续签](#111-refresh-token-续签)
    - [1.12 更新当前用户基本信息](#112-更新当前用户基本信息)
    - [1.13 修改当前用户密码](#113-修改当前用户密码)
  - [2. 用户管理 (`/api/user`)](#2-用户管理-apiuser)
    - [2.1 查询用户列表](#21-查询用户列表)
    - [2.2 查询用户详情](#22-查询用户详情)
    - [2.3 创建用户](#23-创建用户)
    - [2.4 更新用户](#24-更新用户)
    - [2.5 删除用户](#25-删除用户)
    - [2.6 按用户名搜索用户](#26-按用户名搜索用户)
  - [3. 角色管理 (`/api/role`)](#3-角色管理-apirole)
    - [3.1 查询角色列表](#31-查询角色列表)
    - [3.2 查询角色详情](#32-查询角色详情)
    - [3.3 创建角色](#33-创建角色)
    - [3.4 更新角色](#34-更新角色)
    - [3.5 删除角色](#35-删除角色)
    - [3.6 按角色编码搜索角色](#36-按角色编码搜索角色)
  - [4. 业务组管理 (`/api/biz-group`)](#4-业务组管理-apibiz-group)
    - [4.1 查询业务组列表](#41-查询业务组列表)
    - [4.2 查询业务组详情](#42-查询业务组详情)
    - [4.3 列出全部业务组（不分页）](#43-列出全部业务组不分页)
    - [4.4 创建业务组](#44-创建业务组)
    - [4.5 更新业务组](#45-更新业务组)
    - [4.6 删除业务组](#46-删除业务组)
  - [5. 业务功能管理 (`/api/biz-function`)](#5-业务功能管理-apibiz-function)
    - [5.1 查询业务功能列表](#51-查询业务功能列表)
    - [5.2 查询业务功能详情](#52-查询业务功能详情)
    - [5.3 列出全部业务功能（不分页）](#53-列出全部业务功能不分页)
    - [5.4 创建业务功能](#54-创建业务功能)
    - [5.5 更新业务功能](#55-更新业务功能)
    - [5.6 删除业务功能](#56-删除业务功能)
  - [6. 权限管理 (`/api/permission`)](#6-权限管理-apipermission)
    - [6.1 查询权限列表](#61-查询权限列表)
    - [6.2 查询权限详情](#62-查询权限详情)
    - [6.3 列出业务功能下全部权限（不分页）](#63-列出业务功能下全部权限不分页)
    - [6.4 创建权限](#64-创建权限)
    - [6.5 更新权限](#65-更新权限)
    - [6.6 删除权限](#66-删除权限)
    - [6.7 下载导入模板](#67-下载导入模板)
    - [6.8 批量导入权限](#68-批量导入权限)
  - [7. 角色权限绑定 (`/api/role-permission`)](#7-角色权限绑定-apirole-permission)
    - [7.1 查询角色已绑定权限](#71-查询角色已绑定权限)
    - [7.2 保存角色权限绑定（覆盖式）](#72-保存角色权限绑定覆盖式)
  - [8. 授权管理 (`/api/authorization`)](#8-授权管理-apiauthorization)
    - [8.1 查询授权列表](#81-查询授权列表)
    - [8.2 批量新增授权（grant）](#82-批量新增授权grant)
    - [8.3 批量解除授权（revoke）](#83-批量解除授权revoke)
  - [9. 客户端管理 (`/api/client`)](#9-客户端管理-apiclient)
    - [9.1 查询客户端列表](#91-查询客户端列表)
    - [9.2 查询全部客户端](#92-查询全部客户端)
    - [9.3 查询客户端详情](#93-查询客户端详情)
    - [9.4 创建客户端](#94-创建客户端)
    - [9.5 更新客户端](#95-更新客户端)
    - [9.6 删除客户端](#96-删除客户端)
  - [10. 部门管理 (`/api/department`)](#10-部门管理-apidepartment)
    - [10.1 查询部门详情](#101-查询部门详情)
    - [10.2 查询部门树](#102-查询部门树)
    - [10.3 创建部门](#103-创建部门)
    - [10.4 更新部门](#104-更新部门)
    - [10.5 删除部门](#105-删除部门)
  - [11. 流程管理 (`/api/bpm-server/flow`)](#11-流程管理-bpmapiflow)
    - [公共资源](#公共资源)
      - [`FlowDefinition`](#flowdefinition)
      - [`FlowVersion`](#flowversion)
      - [版本状态枚举](#版本状态枚举)
    - [11.1 查询流程定义列表](#111-查询流程定义列表)
    - [11.2 查询流程定义详情](#112-查询流程定义详情)
    - [11.3 创建流程定义](#113-创建流程定义)
    - [11.4 更新流程定义](#114-更新流程定义)
    - [11.5 删除流程定义](#115-删除流程定义)
    - [11.6 查询版本列表](#116-查询版本列表)
    - [11.7 新建版本（基于最新）](#117-新建版本基于最新)
    - [11.8 复制版本](#118-复制版本)
    - [11.9 查询版本详情](#119-查询版本详情)
    - [11.10 查询版本 XML](#1110-查询版本-xml)
    - [11.11 保存版本 XML](#1111-保存版本-xml)
    - [11.12 部署版本](#1112-部署版本)
    - [11.13 挂起版本](#1113-挂起版本)
    - [11.14 激活版本](#1114-激活版本)
    - [11.15 删除版本](#1115-删除版本)
  - [12. 表单管理 (`/api/form`)](#12-表单管理-apiform)
    - [公共资源](#公共资源-1)
      - [`FormItem`](#formitem)
    - [12.1 查询表单列表](#121-查询表单列表)
    - [12.1.1 查询表单列表（全量，不分页）](#1211-查询表单列表全量不分页)
    - [12.2 查询表单详情](#122-查询表单详情)
    - [12.3 创建表单](#123-创建表单)
    - [12.4 更新表单](#124-更新表单)
    - [12.5 删除表单](#125-删除表单)
    - [12.6 保存表单 schema](#126-保存表单-schema)
  - [13. 流程运行时 (`/api/bpm-server/runtime`)](#13-流程运行时-bpmapiruntime)
    - [公共资源](#公共资源-2)
      - [`StartableProcess`](#startableprocess)
      - [`StartProcessParams`](#startprocessparams)
      - [`ProcessInstance`](#processinstance)
      - [`ProcessInstanceItem`](#processinstanceitem)
      - [`TaskItem`](#taskitem)
      - [`NodeHistoryItem`](#nodehistoryitem)
      - [`ApprovalParams`](#approvalparams)
      - [`ApprovalResult`](#approvalresult)
      - [`Operation`](#operation)
    - [13.1 列出可发起的流程](#131-列出可发起的流程)
    - [13.2 查询流程启动表单](#132-查询流程启动表单)
    - [13.3 启动流程实例](#133-启动流程实例)
    - [13.4 列出我的待办任务](#134-列出我的待办任务)
    - [13.5 查询任务详情](#135-查询任务详情)
    - [13.6 审批任务](#136-审批任务)
    - [13.7 查询支持的操作目录](#137-查询支持的操作目录)
    - [13.8 按实例查询当前任务](#138-按实例查询当前任务)
    - [13.9 查询流程实例列表（流程查询页）](#139-查询流程实例列表流程查询页)
    - [13.10 认领任务（签收）](#1310-认领任务签收)
    - [13.11 查询流程实例当前状态](#1311-查询流程实例当前状态)
    - [13.12 查询审批页主数据](#1312-查询审批页主数据)
    - [13.13 查询节点轨迹](#1313-查询节点轨迹)
    - [13.14 查询实例附件](#1314-查询实例附件)
    - [13.15 查询流程图（BPMN + 节点状态）](#1315-查询流程图bpmn--节点状态)
    - [13.16 上传附件](#1316-上传附件)
    - [13.17 下载 / 预览附件内容](#1317-下载--预览附件内容)
    - [13.18 删除临时附件](#1318-删除临时附件)
    - [13.19 查询驳回目标节点](#1319-查询驳回目标节点)
    - [13.20 撤销流程实例](#1320-撤销流程实例)
  - [14. MFA 多因子认证 (`/api/mfa`)](#14-mfa-多因子认证-apimfa)
    - [公共资源](#公共资源-3)
      - [`Factor`](#factor)
      - [`FactorType`](#factortype)
      - [`FactorStatus`](#factorstatus)
    - [14.1 查询已绑定因子](#141-查询已绑定因子)
    - [14.2 发起绑定（enroll）](#142-发起绑定enroll)
    - [14.3 校验并激活因子](#143-校验并激活因子)
    - [14.4 解绑前发送验证码](#144-解绑前发送验证码)
    - [14.5 校验验证码并解绑](#145-校验验证码并解绑)
  - [15. OAuth2 授权 + MFA 强制 (`/api/auth-server/oauth2/mfa`)](#15-oauth2-授权--mfa-强制-apioauth2mfa)
    - [15.1 二次校验 TOTP](#151-二次校验-totp)
    - [15.2 登录流程代理因子绑定](#152-登录流程代理因子绑定)
  - [16. 系统管理 (`/api/system`)](#16-系统管理-apisystem)
    - [16.0 公共约定](#160-公共约定)
    - [16.1 部门管理 (`/api/sys-server/dept`)](#161-部门管理-apisystemdept)
      - [16.1.1 查询部门树](#1611-查询部门树)
      - [16.1.2 创建部门](#1612-创建部门)
      - [16.1.3 更新部门](#1613-更新部门)
      - [16.1.4 删除部门](#1614-删除部门)
      - [16.1.5 导出部门](#1615-导出部门)
      - [16.1.6 下载导入模板](#1616-下载导入模板)
      - [16.1.7 批量导入部门](#1617-批量导入部门)
    - [16.2 职务管理 (`/api/sys-server/position`)](#162-职务管理-apisystemposition)
      - [16.2.1 查询职务列表](#1621-查询职务列表)
      - [16.2.2 查询全部职务](#1622-查询全部职务)
      - [16.2.3 创建职务](#1623-创建职务)
      - [16.2.4 更新职务](#1624-更新职务)
      - [16.2.5 删除职务](#1625-删除职务)
      - [16.2.6 导出职务](#1626-导出职务)
      - [16.2.7 下载导入模板](#1627-下载导入模板)
      - [16.2.8 批量导入职务](#1628-批量导入职务)
      - [16.2.9 查询所有职务等级](#1629-查询所有职务等级)
    - [16.3 用户管理 (`/api/sys-server/user`)](#163-用户管理-apisystemuser)
      - [16.3.1 查询用户列表](#1631-查询用户列表)
      - [16.3.2 查询全部用户](#1632-查询全部用户)
      - [16.3.3 查询用户详情](#1633-查询用户详情)
      - [16.3.4 创建用户](#1634-创建用户)
      - [16.3.5 更新用户](#1635-更新用户)
      - [16.3.6 删除用户](#1636-删除用户)
      - [16.3.7 重置密码](#1637-重置密码)
      - [16.3.8 导出用户](#1638-导出用户)
      - [16.3.9 下载导入模板](#1639-下载导入模板)
      - [16.3.10 批量导入用户](#16310-批量导入用户)
    - [16.4 角色管理 (`/api/sys-server/role`)](#164-角色管理-apisystemrole)
      - [16.4.1 查询角色列表](#1641-查询角色列表)
      - [16.4.2 查询全部角色](#1642-查询全部角色)
      - [16.4.3 创建角色](#1643-创建角色)
      - [16.4.4 更新角色](#1644-更新角色)
      - [16.4.5 删除角色](#1645-删除角色)
    - [16.5 权限管理 (`/api/sys-server/permission`)](#165-权限管理-apisystempermission)
      - [16.5.1 查询权限列表](#1651-查询权限列表)
      - [16.5.2 查询全部权限](#1652-查询全部权限)
      - [16.5.3 查询权限详情](#1653-查询权限详情)
      - [16.5.4 创建权限](#1654-创建权限)
      - [16.5.5 更新权限](#1655-更新权限)
      - [16.5.6 删除权限](#1656-删除权限)
      - [16.5.7 查询当前用户菜单树](#1657-查询当前用户菜单树)
      - [16.5.8 导出菜单](#1658-导出菜单)
      - [16.5.9 下载导入模板](#1659-下载导入模板)
      - [16.5.10 批量导入菜单](#16510-批量导入菜单)
    - [16.6 用户-岗位 (`/api/sys-server/user-post`)](#166-用户-岗位-apisystemuser-post)
      - [16.6.1 查询用户岗位](#1661-查询用户岗位)
      - [16.6.2 分配岗位](#1662-分配岗位)
      - [16.6.3 更新任职记录](#1663-更新任职记录)
      - [16.6.4 取消岗位](#1664-取消岗位)
    - [16.7 岗位-角色 (`/api/sys-server/post-role`)](#167-岗位-角色-apisystempost-role)
      - [16.7.1 查询岗位角色](#1671-查询岗位角色)
      - [16.7.2 分配角色](#1672-分配角色)
      - [16.7.3 移除岗位上的角色](#1673-移除岗位上的角色)
    - [16.8 用户-额外角色 (`/api/sys-server/user-extra-role`)](#168-用户-额外角色-apisystemuser-extra-role)
      - [16.8.1 查询用户额外角色](#1681-查询用户额外角色)
      - [16.8.2 分配额外角色](#1682-分配额外角色)
      - [16.8.3 更新额外角色](#1683-更新额外角色)
      - [16.8.4 移除额外角色](#1684-移除额外角色)
    - [16.9 角色-权限 (`/api/sys-server/role-perm`)](#169-角色-权限-apisystemrole-perm)
      - [16.9.1 查询角色权限](#1691-查询角色权限)
      - [16.9.2 分配权限](#1692-分配权限)
      - [16.9.3 移除角色的权限](#1693-移除角色的权限)
      - [16.9.4 批量保存角色权限](#1694-批量保存角色权限)
    - [16.10 商户管理 (`/api/sys-server/tenant`)](#1610-商户管理-apisystemtenant)
      - [16.10.1 查询商户列表](#16101-查询商户列表)
      - [16.10.2 查询全部商户](#16102-查询全部商户)
      - [16.10.3 创建商户](#16103-创建商户)
      - [16.10.4 更新商户](#16104-更新商户)
      - [16.10.5 删除商户](#16105-删除商户)
      - [16.10.6 导出商户](#16106-导出商户)
      - [16.10.7 下载导入模板](#16107-下载导入模板)
      - [16.10.8 批量导入商户](#16108-批量导入商户)
    - [16.11 岗位管理 (`/api/sys-server/post`)](#1611-岗位管理-apisystempost)
      - [16.11.1 查询岗位列表](#16111-查询岗位列表)
      - [16.11.2 查询全部岗位](#16112-查询全部岗位)
      - [16.11.3 创建岗位](#16113-创建岗位)
      - [16.11.4 更新岗位](#16114-更新岗位)
      - [16.11.5 删除岗位](#16115-删除岗位)
      - [16.11.6 导出岗位](#16116-导出岗位)
      - [16.11.7 下载导入模板](#16117-下载导入模板)
      - [16.11.8 批量导入岗位](#16118-批量导入岗位)
  - [附录：系统管理页面与接口对应关系](#附录系统管理页面与接口对应关系)


## 0. 公共请求头

> 所有 `/api/sys-server/*` 请求由前端统一拦截器（`src/requestErrorConfig.ts`）带上这几个头，服务端按需读取。

| Header            | 类型   | 必填 | 说明                                                                                              |
| ----------------- | ------ | ---- | ------------------------------------------------------------------------------------------------- |
| `Accept-Language` | `String` | 是   | 当前语言，如 `zh-CN` / `en-US`                                                                    |
| `X-Timezone`      | `String` | 是   | 当前时区，如 `Asia/Shanghai` / `UTC`，服务端按它渲染时间                                            |
| `X-Tenant-ID`     | `String` | 否   | **当前操作的商户 id**。平台用户（`tenantId = 1`）必带这个头；非平台用户不带 —— 他们的商户由登录态决定 |

> `X-Tenant-ID` 的来源：平台用户（`tenantId = 1`）登录后，顶栏会出现商户下拉框，**必选、不可清空**，
> 默认选中自己所属的商户（平台管理）。选中后 id 存在 localStorage，刷新页面仍然生效。
> 非平台用户不带这个头 —— 他们没有切换商户的余地。

> 示例
> ```http
> GET {{host}}/api/sys-server/tenants
> Accept-Language: zh-CN
> X-Timezone: Asia/Shanghai
> X-Tenant-ID: 2
> ```

---

## 1. 认证模块 

![登录流程](<Login Process.png>)

### 1.1 查询当前用户

> 获取当前登录用户。未登录时返回 `401` 

- Endpoint : `GET /api/sys-server/currentUser`

- 请求

无

- 响应

| 字段              | 类型           | 说明                          |
| ----------------- | -------------- | ----------------------------- |
| `id`              | number         | 用户 id                       |
| `username`        | string         | 用户名（登录标识，不可修改）  |
| `displayName`     | string         | 姓名                          |
| `email`           | string         | 邮箱                          |
| `phone`           | string \| null | 手机号，未填写时为 `null`     |
| `passwordStrength`| string         | 当前密码强度：`弱` / `中` / `强` |
| `tenantId`       | string         | 所属租户 id：`1` = 平台，其他 = 租户 |

### 1.2 登录跳转

> 浏览器跳转登录页面, 参考登录流程

- Endpoint : `GET /api/login`

- 请求

无

- 响应

返回 `302`, 跳转到登录页


### 1.3 登录

> 表单登录。用户名密码通过后,服务端根据当前用户的 TOTP 绑定状态决定下一步:
>
> - 无 TOTP → 直接写登录态,成功
> - 已绑定 TOTP → 返回 `MFA-TOTP-REQUIRED`,`data` 为 BOUND `factorId`,前端进入 [§15.1](#151-二次校验-totp) 二次校验
> - 未绑定 TOTP → 返回 `MFA-TOTP-SETUP-REQUIRED`,前端先调 [§15.2](#152-登录流程代理因子绑定) enroll 拿 PENDING 因子,再调 [§15.1](#151-二次校验-totp) (`enroll=true`) 把"激活 + 二次校验"合一
>
> 二次校验成功的响应同形 —— `data` 为 `SavedRequest` URL(无 SavedRequest 时为空串),前端 `window.location.href = data || '/'`。

- Endpoint : `POST /api/login`

- 请求

`Content-Type: application/x-www-form-urlencoded`

| 字段       | 类型   | 必填 | 说明 |
| ---------- | ------ | ---- | ---- |
| `username` | string | 是   | 账号 |
| `password` | string | 是   | 密码 |

> 示例
> ```http
> ### 登录
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/login
> Content-Type: application/x-www-form-urlencoded
>
> username=admin
> &password=ant.design
> ```

- 响应

| 字段         | 类型            | 必填 | 说明                                                                                                                                          |
| ------------ | --------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`       | `string \| Long` | 否   | 成功时返回重定向地址;`MFA-TOTP-REQUIRED` 时为 BOUND TOTP `factorId`(传给 [§15.1](#151-二次校验-totp));其它错误码时为 `null`                |
| `errorCode`  | `string`        | 否   | 业务错误码。`AUTH-001` 账号或密码错误;`MFA-TOTP-REQUIRED` 已绑定 TOTP 待二次校验;`MFA-TOTP-SETUP-REQUIRED` 未绑定 TOTP 待先 enroll 再合一校验 |

> 示例(成功)
> ```json
> {
>  "success": true,
>  "data": "/",
>  "errorMessage": "登录成功"
> }
> ```
>
> 示例(账号或密码错误)
> ```json
> {
>   "success": false,
>   "errorCode": "AUTH-001",
>   "errorMessage": "账号或密码错误",
>   "showType": 2,
>   "data": null
> }
> ```
>
> 示例(已绑定 TOTP,需二次校验)
> ```json
> {
>   "success": false,
>   "errorCode": "MFA-TOTP-REQUIRED",
>   "errorMessage": "需要 TOTP 二次验证",
>   "showType": 0,
>   "data": 1
> }
> ```
>
> 示例(未绑定 TOTP,需先 enroll 再合一校验)
> ```json
> {
>   "success": false,
>   "errorCode": "MFA-TOTP-SETUP-REQUIRED",
>   "errorMessage": "需要先绑定 TOTP 验证器",
>   "showType": 0,
>   "data": null
> }
> ```

### 1.4 登出

> 登出后服务端清除登录态，前端需再调一次 `GET /api/sys-server/currentUser`；此时因无会话返回 `401`，全局错误处理会自动 `window.location.href = '/api/login?redirect_uri=...'` → 经 `302` 跳转到 `/user/login`。

- Endpoint : `POST /api/sys-server/logout`

- 请求

无

- 响应

服务端清除登录态；前端收到 `success=true` 后再调一次 [`1.1 GET /api/sys-server/currentUser`](#11-查询当前用户) 触发跳转。

| 字段   | 类型   | 必填 | 说明 |
| ------ | ------ | ---- | ---- |
| `data` | null   | 否   | 无业务数据，登录态已在服务端被销毁 |

### 1.5 扫码登录概述

> PC 与 移动端 通过 `ticket` + 一次性 `authCode` 桥接登录态。涉及 5 个端点（1.6 ~ 1.10），所有路径统一以 `/api` 开头。

#### 整体流程

```
┌─────────┐                  服务端                   ┌─────────┐
│   PC    │                                          │ Mobile  │
└────┬────┘                                          └────┬────┘
     │  POST /api/qr/generate                             │
     │ ───────────────────────────────►                  │
     │  { ticket }                                       │
     │ ◄──────────────────────────────                   │
     │                                                   │
     │  渲染二维码 tjava://scancode?ticket={ticket}    │
     │                                                   │
     │  GET  /api/qr/{ticket}/status   (轮询)            │
     │ ───────────────────────────────►                  │
     │  { status: WAITING }                              │
     │ ◄──────────────────────────────                   │
     │                                                   │
     │                                          POST /api/qr/{ticket}/scan  (Mobile 已登录)
     │                                          ──────────────────────────────►
     │  GET  /api/qr/{ticket}/status                       { success }
     │ ───────────────────────────────►                  ◄─────────────────────────────
     │  { status: SCANNED, userId }                      │
     │ ◄──────────────────────────────                   │
     │                                          POST /api/qr/{ticket}/confirm
     │                                          ──────────────────────────────►
     │  GET  /api/qr/{ticket}/status                       { authCode }
     │ ───────────────────────────────►                  ◄─────────────────────────────
     │  { status: CONFIRMED, userId, authCode }         │
     │ ◄──────────────────────────────                   │
     │                                                   │
     │  POST /api/login/qr-code?authCode=...              │
     │ ───────────────────────────────►                  │
     │  { success }  (PC 写入 JSESSIONID)                │
     │ ◄──────────────────────────────                   │
```

#### 状态机

| 状态       | 触发                                          | 说明                              |
| ---------- | --------------------------------------------- | --------------------------------- |
| `WAITING`  | PC `POST /api/qr/generate`                    | ticket 已生成，等待 Mobile 扫码    |
| `SCANNED`  | Mobile `POST /api/qr/{ticket}/scan`           | Mobile 已扫码，等待确认           |
| `CONFIRMED`| Mobile `POST /api/qr/{ticket}/confirm`        | 已签发 `authCode`，等待 PC 兑换   |
| `EXPIRED`  | ticket 不存在 / TTL 超时 / 状态非法           | 对外统一表达                      |

#### 关键参数

| 字段         | 类型   | 说明                                                              |
| ------------ | ------ | ----------------------------------------------------------------- |
| `ticket`     | UUID   | ticket 标识。ticket TTL = 5 分钟                                  |
| `authCode`   | UUID   | 一次性兑换码，TTL = 60 秒，PC 兑换后立即失效                      |

> **二维码内容**：服务端不下发 `qrContent` 字段。PC 端拿到 `ticket` 后自行拼成 `tjava://scancode?ticket={ticket}` 写入二维码，移动端按 scheme 路由到扫码确认页。

#### 错误约定

- 未登录访问 `/api/qr/{ticket}/scan` / `/api/qr/{ticket}/confirm` → `401`
- `confirm` 状态非法（未扫码 / ticket 不存在 / 用户不匹配） → 响应体 `success=false`，`errorMessage` 描述原因
- `authCode` 无效 / 已使用 / 已过期 → 响应体 `success=false`，`errorMessage = "invalid or expired authCode"`

### 1.6 生成扫码登录 ticket

> PC 申请新 ticket，前端拼成 `tjava://scancode?ticket={ticket}` 渲染二维码。

- Endpoint : `POST /api/qr/generate`
- 鉴权 : 无

- 请求

无

- 响应

| 字段         | 类型   | 说明                           |
| ------------ | ------ | ------------------------------ |
| `ticket`     | string | ticket 标识（UUID），PC 渲染二维码时拼成 `tjava://scancode?ticket={ticket}` |

> 示例
> ```http
> POST {{host}}/api/qr/generate
> ```
> ```json
> {
>   "success": true,
>   "data": {
>     "ticket": "8f3b0a6e-2f4b-4d2e-9a1b-3c8d2e7f6a01"
>   }
> }
> ```

### 1.7 轮询扫码登录状态

> PC 在等待期间定时轮询。ticket 不存在或已过期一律按 `EXPIRED` 返回。

- Endpoint : `GET /api/qr/{ticket}/status`
- 鉴权 : 无

- 路径参数

| 字段     | 类型   | 说明               |
| -------- | ------ | ------------------ |
| `ticket` | string | 1.6 返回的 ticket |

- 响应

| 字段         | 类型     | 说明                                                              |
| ------------ | -------- | ----------------------------------------------------------------- |
| `status`     | string   | `WAITING` / `SCANNED` / `CONFIRMED` / `EXPIRED`                   |
| `userId`     | number?  | Mobile 用户 id；`SCANNED` / `CONFIRMED` 时返回                    |
| `authCode`   | string?  | 仅 `CONFIRMED` 时返回的一次性兑换码                               |

> 示例（WAITING）
> ```json
> { "success": true, "data": { "status": "WAITING" } }
> ```
>
> 示例（CONFIRMED）
> ```json
> {
>   "success": true,
>   "data": {
>     "status": "CONFIRMED",
>     "userId": 1,
>     "authCode": "7c1f8e2a-9b4d-4a6f-b2e1-5d3a7c9f0e88"
>   }
> }
> ```

### 1.8 移动端扫码

> Mobile 已登录状态下调用，把 ticket 标记为 `SCANNED`。

- Endpoint : `POST /api/qr/{ticket}/scan`
- 鉴权 : **Mobile 必须已登录**（携带 `JSESSIONID`）

- 路径参数

| 字段     | 类型   | 说明           |
| -------- | ------ | -------------- |
| `ticket` | string | 1.6 返回的 ticket |

- 请求

无

- 响应

成功

> ```json
> { "success": true, "data": null }
> ```

未登录

> HTTP `401`，响应体为空

### 1.9 移动端确认登录

> Mobile 确认登录，服务端签发一次性 `authCode` 返回给 Mobile，同时 ticket 进入 `CONFIRMED`。

- Endpoint : `POST /api/qr/{ticket}/confirm`
- 鉴权 : **Mobile 必须已登录**（携带 `JSESSIONID`），且为扫码用户本人

- 路径参数

| 字段     | 类型   | 说明           |
| -------- | ------ | -------------- |
| `ticket` | string | 1.6 返回的 ticket |

- 请求

无

- 响应

成功

| 字段   | 类型   | 说明              |
| ------ | ------ | ----------------- |
| `data` | string | 一次性 `authCode` |

> 示例
> ```json
> {
>   "success": true,
>   "data": "7c1f8e2a-9b4d-4a6f-b2e1-5d3a7c9f0e88"
> }
> ```

未登录 → HTTP `401`，响应体为空。

状态非法（未扫码 / 已过期 / 用户不匹配） → 响应体

> ```json
> {
>   "success": false,
>   "data": null,
>   "errorMessage": "ticket 当前状态不允许确认: WAITING"
> }
> ```

### 1.10 PC 用 authCode 兑换登录态

> PC 用 `authCode` 兑换登录态，调用后 `authCode` 立即失效；服务端把 `AuthUser` 写入 PC 的 `JSESSIONID`。

- Endpoint : `POST /api/login/qr-code`
- 鉴权 : 无

- 请求参数

| 字段       | 类型   | 必填 | 说明                                            |
| ---------- | ------ | ---- | ----------------------------------------------- |
| `authCode` | string | 是   | 1.7 轮询到的 `authCode`，或 1.9 Mobile 拿到的值 |

> 示例
> ```http
> POST {{host}}/api/login/qr-code?authCode=7c1f8e2a-9b4d-4a6f-b2e1-5d3a7c9f0e88
> ```

- 响应

成功 → HTTP `200`，PC 的 `Set-Cookie: JSESSIONID=...` 写入浏览器

> ```json
> { "success": true, "data": "/" }
> ```

失败（`authCode` 无效 / 已使用 / 已过期）

> ```json
> {
>   "success": false,
>   "data": null,
>   "errorMessage": "invalid or expired authCode"
> }
> ```

> 一次性约束：同一个 `authCode` 第二次调用立即返回失败。`authCode` TTL = 60 秒。

### 1.11 Refresh Token 续签

> 前端直接请求接口即可，移动端需要将 Refresh Token 放到 header 里面

- Endpoint : `PUT /api/sys-server/refreshToken`

- 请求

无 body。

| Header             | 类型   | 必填 | 说明 |
| ------------------ | ------ | ---- | ---- |
| `X-RefreshToken`   | string | 是   | 当前持有的 refresh token（来自上次登录 / 上次续签响应）。Cookie 里 path=`/api/sys-server/refreshToken` 的 `refresh_token` 会被前端 fetch 自动带上； |

- 响应（200）

```json
{
  "success": true,
  "data": {
    "access_token": "eyJraWQiOiI1Nzg1MGQyZi1mNmE4LTQ5YWQtOWExNC1lYmZmZGZiODRhMDIiLCJhbGciOiJSUzI1NiJ9...",
    "token_type": "Bearer",
    "refresh_token": "7xCf1-07NvQI8p6hdM001P6z1SAfFpfE3Nkabvg3T0W2_4GmnLIZYJZQThkv3bW"
  }
}
```

| 字段                      | 类型   | 说明 |
| ------------------------- | ------ | ---- |
| `data.access_token`       | string | 新的 access_token JWT（默认 1 小时有效，由 `JwtGenerator` 用 auth-server JWK 签名） |
| `data.token_type`         | string | 固定 `"Bearer"` |
| `data.refresh_token`      | string | 新的 refresh_token（旧的同时失效；不返回 `expires_in`——服务端按 `TokenSettings.refreshTokenTimeToLive` 默认 30 天生效） |

- 副作用（响应同时写入的 cookie）

| Cookie 名       | Path                | HttpOnly | Domain       | 说明 |
| --------------- | ------------------- | -------- | ------------ | ---- |
| `access_token`  | `/`                 | 是       | `tjava.com`  | 新 access_token |
| `refresh_token` | `/api/sys-server/logout`       | 是       | `tjava.com`  | 新 refresh_token（专门为登出端点 path，让登出时也能读到） |
| `refresh_token` | `/api/sys-server/refreshToken` | 是       | `tjava.com`  | 新 refresh_token（专门为本端点 path，让前端 fetch 自动带上） |

- 失败响应

| HTTP | `errorMessage` / 现象 | 原因 |
| ---- | --------------------- | ---- |
| 401  | （未鉴权场景，refresh_token 缺失或解析失败）| `AuthorizationHeaderTokenToAttributeFilter` 拿不到 `X-RefreshToken`，attribute 为 null，Filter 跳过逻辑 |

### 1.12 更新当前用户基本信息

> 「个人设置」页（`/account/settings`）保存基本信息时调用。用户名是登录标识，不允许修改。

- Endpoint : `PUT /api/sys-server/currentUser`

- 请求

**请求体**（部分字段，不传表示不修改）

| 字段         | 类型             | 必填 | 说明                                                                        |
| ------------ | ---------------- | ---- | --------------------------------------------------------------------------- |
| `displayName`| `String`         | 否   | 姓名。去掉首尾空格后不能为空                                                  |
| `email`      | `String`         | 否   | 邮箱。需符合邮箱格式                                                        |
| `phone`      | `String \| null` | 否   | 手机号。非空时需为 11 位、以 `1` 开头；`null` 或空串表示清空                  |

> 示例
> ```http
> ### 更新当前用户基本信息
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/currentUser
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "displayName": "张三",
>   "email": "zhangsan@tjava.local",
>   "phone": "13800000003"
> }
> ```

- 响应

字段同 [1.1](#11-查询当前用户)；`data` 为更新后的用户资料。

- 失败

| `errorCode`   | `errorMessage`   | 原因                                     |
| ------------- | ---------------- | ---------------------------------------- |
| `PROFILE-400` | 姓名不能为空     | `displayName` 去掉首尾空格后为空         |
| `PROFILE-400` | 邮箱格式不正确   | `email` 不符合邮箱格式                   |
| `PROFILE-400` | 手机号格式不正确 | `phone` 非空且不是 11 位手机号           |
| `401`         | 请先登录         | 未登录                                   |

### 1.13 修改当前用户密码

> 「个人设置」页（`/account/settings`）修改当前登录用户密码时调用。修改成功后新口令立即生效。

- Endpoint : `PUT /api/sys-server/currentUser/password`

- 请求

**请求体**

| 字段         | 类型     | 必填 | 说明                                             |
| ------------ | -------- | ---- | ------------------------------------------------ |
| `oldPassword` | `String` | 是   | 当前密码                                         |
| `newPassword` | `String` | 是   | 新密码，至少 6 位，且不能与当前密码相同          |

> 示例
> ```http
> ### 修改当前用户密码
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/currentUser/password
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "oldPassword": "111",
>   "newPassword": "123456"
> }
> ```

> mock 环境的初始口令是 `111`（与 `POST /api/login` 一致），改密后新口令立即生效。

- 响应

| 字段   | 类型 | 说明                       |
| ------ | ---- | -------------------------- |
| `data` | null | 无业务数据，密码已更新     |

- 失败

| `errorCode` | `errorMessage`         | 原因                             |
| ----------- | ---------------------- | -------------------------------- |
| `PWD-401`   | 原密码不正确           | `oldPassword` 与当前密码不匹配    |
| `PWD-400`   | 新密码至少 6 位        | `newPassword` 长度不足            |
| `PWD-400`   | 新密码不能与原密码相同 | `newPassword` 与 `oldPassword` 相同 |
| `401`       | 请先登录               | 未登录                           |


---

## 2. 用户管理 (`/api/user`)

### 2.1 查询用户列表

> 列出全部用户，支持按用户名/邮箱/状态过滤。

- Endpoint : `GET /api/users`

- 请求

| 字段           | 类型     | 必填 | 说明                    |
| -------------- | -------- | ---- | ----------------------- |
| `page`         | `Int`    | 是   | 当前页码，从 1 开始     |
| `size`         | `Int`    | 是   | 每页大小，默认 10       |
| `username`     | `String` | 否   | 模糊匹配                |
| `email`        | `String` | 否   | 模糊匹配                |
| `phone`        | `String` | 否   | 模糊匹配                |
| `status`       | `Int`    | 否   | `0` 禁用 / `1` 启用     |
| `deptId`       | `Long`   | 否   | 所属部门 id（精确）     |
| `leaderUserId` | `Long`   | 否   | 上级领导 userId（精确） |

> 示例
> ```http
> ### 查询用户列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/users
> ?page=1
> &size=10
> &username=admin
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型         | 必填 | 说明     |
| ------------ | ------------ | ---- | -------- |
| `success`    | `Boolean`    | 是   | 是否成功 |
| `data`       | `Object`     | 是   | 响应数据 |
| `data.list`  | `List<User>` | 是   | 用户列表 |
| `data.page`  | `Int`        | 是   | 当前页码 |
| `data.size`  | `Int`        | 是   | 每页大小 |
| `data.total` | `Long`       | 是   | 总数     |

**`User` 字段**：

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `id`             | `Long`   | 是   | 用户主键                           |
| `username`       | `String` | 是   | 用户名                             |
| `email`          | `String` | 是   | 邮箱                               |
| `phone`          | `String` | 否   | 手机号                             |
| `status`         | `Int`    | 是   | `0` 禁用 / `1` 启用                |
| `deptId`         | `Long`   | 否   | 所属部门 id                        |
| `deptName`       | `String` | 否   | 所属部门名称（冗余字段，仅展示）   |
| `leaderUserId`   | `Long`   | 否   | 上级领导 userId                    |
| `leaderUserName` | `String` | 否   | 上级领导用户名（冗余字段，仅展示） |
| `createBy`       | `Long`   | 是   | 创建人 id                          |
| `createByName`   | `String` | 是   | 创建人用户名                       |
| `updateBy`       | `Long`   | 是   | 更新人 id                          |
| `updateByName`   | `String` | 是   | 更新人用户名                       |
| `createTime`     | `Date`   | 是   | 创建时间                           |
| `updateTime`     | `Date`   | 是   | 更新时间                           |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "username": "admin",
>         "email": "admin@tjava.local",
>         "phone": "13800138000",
>         "status": 1,
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "system",
>         "createTime": "2026-01-01T09:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 5
>   }
> }
> ```

### 2.2 查询用户详情

> 根据主键查询单个用户。

- Endpoint : `GET /api/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

> 示例
> ```http
> ### 查询用户详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/user/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [2.1](#21-查询用户列表) 中 `User`；`data` 即为用户对象。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 1,
>     "username": "admin",
>     "email": "admin@tjava.local",
>     "phone": "13800138000",
>     "status": 1,
>     "createBy": 1,
>     "createByName": "system",
>     "updateBy": 1,
>     "updateByName": "system",
>     "createTime": "2026-01-01T09:00:00+08:00",
>     "updateTime": "2026-08-01T09:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 用户不存在     |

### 2.3 创建用户

> 新建一个用户。

- Endpoint : `POST /api/user`

- 请求

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `username`       | `String` | 是   | 用户名唯一                         |
| `email`          | `String` | 是   | 邮箱                               |
| `phone`          | `String` | 否   | 手机号                             |
| `password`       | `String` | 是   | 密码                               |
| `deptId`         | `Long`   | 否   | 所属部门 id                        |
| `deptName`       | `String` | 否   | 所属部门名称（冗余字段，仅展示）   |
| `leaderUserId`   | `Long`   | 否   | 上级领导 userId                    |
| `leaderUserName` | `String` | 否   | 上级领导用户名（冗余字段，仅展示） |

> 示例
> ```http
> ### 创建用户
> @host = http://auth.tjava.com
>
> POST {{host}}/api/user
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "username": "newuser",
>   "email": "newuser@tjava.local",
>   "phone": "13800138001",
>   "password": "123456"
> }
> ```

- 响应

字段同 [2.1](#21-查询用户列表) 中 `User`；`data` 为新创建的用户对象。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 6,
>     "username": "newuser",
>     "email": "newuser@tjava.local",
>     "phone": "13800138001",
>     "status": 1,
>     "createBy": 1,
>     "createByName": "admin",
>     "updateBy": 1,
>     "updateByName": "admin",
>     "createTime": "2026-08-05T10:00:00+08:00",
>     "updateTime": "2026-08-05T10:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`       |
| ----------- | -------------------- |
| null        | 用户名和邮箱不能为空 |
| null        | 用户名已存在         |

### 2.4 更新用户

> 按主键更新用户信息（部分字段）。

- Endpoint : `PUT /api/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

**请求体**（`Partial<User>`，`username` 不可更新）

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `email`          | `String` | 否   | 邮箱                               |
| `phone`          | `String` | 否   | 手机号                             |
| `status`         | `Int`    | 否   | 状态                               |
| `deptId`         | `Long`   | 否   | 所属部门 id                        |
| `deptName`       | `String` | 否   | 所属部门名称（冗余字段，仅展示）   |
| `leaderUserId`   | `Long`   | 否   | 上级领导 userId                    |
| `leaderUserName` | `String` | 否   | 上级领导用户名（冗余字段，仅展示） |

> 示例
> ```http
> ### 更新用户
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/user/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "email": "admin-new@tjava.local",
>   "status": 1
> }
> ```

- 响应

字段同 [2.1](#21-查询用户列表) 中 `User`；`data` 为更新后的用户对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 用户不存在     |

### 2.5 删除用户

> 根据主键删除用户。

- Endpoint : `DELETE /api/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

> 示例
> ```http
> ### 删除用户
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/user/6
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型      | 必填 | 说明             |
| --------- | --------- | ---- | ---------------- |
| `success` | `Boolean` | 是   | 是否成功         |
| `data`    | `User`    | 是   | 被删除的用户对象 |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 6,
>     "username": "newuser",
>     "email": "newuser@tjava.local",
>     "phone": "13800138001",
>     "status": 1,
>     "createBy": 1,
>     "createByName": "admin",
>     "updateBy": 1,
>     "updateByName": "admin",
>     "createTime": "2026-08-05T10:00:00+08:00",
>     "updateTime": "2026-08-05T10:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 用户不存在     |

---

### 2.6 按用户名搜索用户

> 用于部门负责人等场景的下拉选择；按 `username` 做左模糊匹配（不分页）。

- Endpoint : `GET /api/users/search`

- 请求

| 字段       | 类型     | 必填 | 说明                     |
| ---------- | -------- | ---- | ------------------------ |
| `username` | `String` | 否   | 关键词；空字符串会返回空 |

> 示例
> ```http
> ### 按用户名搜索用户
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/users/search
> ?username=zha
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型         | 必填 | 说明                     |
| --------- | ------------ | ---- | ------------------------ |
| `success` | `Boolean`    | 是   | 是否成功                 |
| `data`    | `List<User>` | 是   | 匹配的用户列表（无分页） |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 3,
>       "username": "zhangsan",
>       "email": "zhangsan@tjava.local",
>       "phone": "13800138002",
>       "status": 1,
>       "createBy": 1,
>       "createByName": "admin",
>       "updateBy": 1,
>       "updateByName": "admin",
>       "createTime": "2026-03-10T14:20:00+08:00",
>       "updateTime": "2026-08-03T14:20:00+08:00"
>     }
>   ]
> }
> ```

---

## 3. 角色管理 (`/api/role`)

### 3.1 查询角色列表

> 列出全部角色，支持按 `roleName` / `roleCode` / `status` 过滤。

- Endpoint : `GET /api/roles`

- 请求

| 字段       | 类型     | 必填 | 说明                |
| ---------- | -------- | ---- | ------------------- |
| `page`     | `Int`    | 是   | 当前页码            |
| `size`     | `Int`    | 是   | 每页大小            |
| `roleName` | `String` | 否   | 模糊匹配            |
| `roleCode` | `String` | 否   | 模糊匹配            |
| `status`   | `Int`    | 否   | `0` 禁用 / `1` 启用 |

> 示例
> ```http
> ### 查询角色列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/roles
> ?page=1
> &size=10
> &roleCode=admin
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型         | 必填 | 说明     |
| ------------ | ------------ | ---- | -------- |
| `success`    | `Boolean`    | 是   | 是否成功 |
| `data`       | `Object`     | 是   | 响应数据 |
| `data.list`  | `List<Role>` | 是   | 角色列表 |
| `data.page`  | `Int`        | 是   | 当前页码 |
| `data.size`  | `Int`        | 是   | 每页大小 |
| `data.total` | `Long`       | 是   | 总数     |

**`Role` 字段**：

| 字段           | 类型     | 必填 | 说明                 |
| -------------- | -------- | ---- | -------------------- |
| `id`           | `Long`   | 是   | 角色主键             |
| `roleName`     | `String` | 是   | 角色名称             |
| `roleCode`     | `String` | 是   | 角色编码（业务唯一） |
| `description`  | `String` | 是   | 描述                 |
| `status`       | `Int`    | 是   | `0` 禁用 / `1` 启用  |
| `createBy`     | `Long`   | 是   | 创建人 id            |
| `createByName` | `String` | 是   | 创建人用户名         |
| `updateBy`     | `Long`   | 是   | 更新人 id            |
| `updateByName` | `String` | 是   | 更新人用户名         |
| `createTime`   | `Date`   | 是   | 创建时间             |
| `updateTime`   | `Date`   | 是   | 更新时间             |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "roleName": "超级管理员",
>         "roleCode": "super_admin",
>         "description": "拥有系统全部权限",
>         "status": 1,
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "system",
>         "createTime": "2026-01-01T09:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 5
>   }
> }
> ```

### 3.2 查询角色详情

> 根据主键查询单个角色。

- Endpoint : `GET /api/role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 角色主键 |

> 示例
> ```http
> ### 查询角色详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/role/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [3.1](#31-查询角色列表) 中 `Role`；`data` 即为角色对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 角色不存在     |

### 3.3 创建角色

> 新建一个角色。

- Endpoint : `POST /api/role`

- 请求

| 字段          | 类型     | 必填 | 说明             |
| ------------- | -------- | ---- | ---------------- |
| `roleName`    | `String` | 是   | 角色名称         |
| `roleCode`    | `String` | 是   | 编码（业务唯一） |
| `description` | `String` | 否   | 描述，默认 `''`  |
| `status`      | `Int`    | 否   | 默认 `1`         |

> 示例
> ```http
> ### 创建角色
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/role
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "roleName": "审计员",
>   "roleCode": "auditor",
>   "description": "只读访问权限",
>   "status": 1
> }
> ```

- 响应

字段同 [3.1](#31-查询角色列表) 中 `Role`；`data` 为新创建的角色对象。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| null        | 角色名称和角色编码不能为空 |
| null        | 角色编码已存在             |

### 3.4 更新角色

> 按主键更新角色信息（部分字段）。

- Endpoint : `PUT /api/role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 角色主键 |

**请求体**（`Partial<Role>`）

| 字段          | 类型     | 必填 | 说明     |
| ------------- | -------- | ---- | -------- |
| `roleName`    | `String` | 否   | 角色名称 |
| `roleCode`    | `String` | 否   | 角色编码 |
| `description` | `String` | 否   | 描述     |
| `status`      | `Int`    | 否   | 状态     |

> 示例
> ```http
> ### 更新角色
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/role/5
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "description": "只读访问权限（已更新）"
> }
> ```

- 响应

字段同 [3.1](#31-查询角色列表) 中 `Role`；`data` 为更新后的角色对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 角色不存在     |

### 3.5 删除角色

> 根据主键删除角色。

- Endpoint : `DELETE /api/role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 角色主键 |

> 示例
> ```http
> ### 删除角色
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/role/5
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型      | 必填 | 说明             |
| --------- | --------- | ---- | ---------------- |
| `success` | `Boolean` | 是   | 是否成功         |
| `data`    | `Role`    | 是   | 被删除的角色对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 角色不存在     |

---

## 4. 业务组管理 (`/api/biz-group`)

> 业务组用于对业务功能进行分类。表名沿用旧实现 `biz_group`，外层加 `sys_` 前缀。

### 4.1 查询业务组列表

> 列出全部业务组，支持按 `groupName` / `groupCode` 过滤。

- Endpoint : `GET /api/biz-groups`

- 请求

| 字段        | 类型     | 必填 | 说明     |
| ----------- | -------- | ---- | -------- |
| `page`      | `Int`    | 是   | 当前页码 |
| `size`      | `Int`    | 是   | 每页大小 |
| `groupName` | `String` | 否   | 模糊匹配 |
| `groupCode` | `String` | 否   | 模糊匹配 |

> 示例
> ```http
> ### 查询业务组列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-groups
> ?page=1
> &size=10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型                 | 必填 | 说明       |
| ------------ | -------------------- | ---- | ---------- |
| `success`    | `Boolean`            | 是   | 是否成功   |
| `data`       | `Object`             | 是   | 响应数据   |
| `data.list`  | `List<BizGroupItem>` | 是   | 业务组列表 |
| `data.page`  | `Int`                | 是   | 当前页码   |
| `data.size`  | `Int`                | 是   | 每页大小   |
| `data.total` | `Long`               | 是   | 总数       |

**`BizGroupItem` 字段**：

| 字段           | 类型     | 必填 | 说明             |
| -------------- | -------- | ---- | ---------------- |
| `id`           | `Long`   | 是   | 业务组主键       |
| `groupCode`    | `String` | 是   | 编码（业务唯一） |
| `groupName`    | `String` | 是   | 业务组名称       |
| `createBy`     | `Long`   | 是   | 创建人 id        |
| `createByName` | `String` | 是   | 创建人用户名     |
| `updateBy`     | `Long`   | 是   | 更新人 id        |
| `updateByName` | `String` | 是   | 更新人用户名     |
| `createTime`   | `Date`   | 是   | 创建时间         |
| `updateTime`   | `Date`   | 是   | 更新时间         |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "groupCode": "user_center",
>         "groupName": "用户中心",
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "system",
>         "createTime": "2026-01-01T09:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 3
>   }
> }
> ```

### 4.2 查询业务组详情

> 根据主键查询单个业务组。

- Endpoint : `GET /api/biz-group/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 业务组主键 |

> 示例
> ```http
> ### 查询业务组详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-group/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [4.1](#41-查询业务组列表) 中 `BizGroupItem`；`data` 即为业务组对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务组不存在   |

### 4.3 列出全部业务组（不分页）

> 一次性返回全部业务组，主要用于「角色权限绑定」等场景的下拉/树形选择。

- Endpoint : `GET /api/biz-groups/all`

- 请求

无

> 示例
> ```http
> ### 列出全部业务组
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-groups/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型                 | 必填 | 说明       |
| --------- | -------------------- | ---- | ---------- |
| `success` | `Boolean`            | 是   | 是否成功   |
| `data`    | `List<BizGroupItem>` | 是   | 全部业务组 |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "groupCode": "user_center",
>       "groupName": "用户中心",
>       "createBy": 1,
>       "createByName": "system",
>       "updateBy": 1,
>       "updateByName": "system",
>       "createTime": "2026-01-01T09:00:00+08:00",
>       "updateTime": "2026-08-01T09:00:00+08:00"
>     }
>   ]
> }
> ```

### 4.4 创建业务组

> 新建一个业务组。

- Endpoint : `POST /api/biz-group`

- 请求

| 字段        | 类型     | 必填 | 说明             |
| ----------- | -------- | ---- | ---------------- |
| `groupName` | `String` | 是   | 业务组名称       |
| `groupCode` | `String` | 是   | 编码（业务唯一） |

> 示例
> ```http
> ### 创建业务组
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/biz-group
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "groupName": "审计中心",
>   "groupCode": "audit_center"
> }
> ```

- 响应

字段同 [4.1](#41-查询业务组列表) 中 `BizGroupItem`；`data` 为新创建的业务组对象。

- 失败

| `errorCode` | `errorMessage`           |
| ----------- | ------------------------ |
| null        | 业务组名称和编码不能为空 |
| null        | 业务组编码已存在         |

### 4.5 更新业务组

> 按主键更新业务组信息（部分字段）。

- Endpoint : `PUT /api/biz-group/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 业务组主键 |

**请求体**（`Partial<BizGroupItem>`，`groupCode` 不可更新）

| 字段        | 类型     | 必填 | 说明       |
| ----------- | -------- | ---- | ---------- |
| `groupName` | `String` | 否   | 业务组名称 |

> 示例
> ```http
> ### 更新业务组
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/biz-group/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "groupName": "审计中心（已更新）"
> }
> ```

- 响应

字段同 [4.1](#41-查询业务组列表) 中 `BizGroupItem`；`data` 为更新后的业务组对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务组不存在   |

### 4.6 删除业务组

> 根据主键删除业务组。

- Endpoint : `DELETE /api/biz-group/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 业务组主键 |

> 示例
> ```http
> ### 删除业务组
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/biz-group/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功           |
| `data`    | `BizGroupItem` | 是   | 被删除的业务组对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务组不存在   |

---

## 5. 业务功能管理 (`/api/biz-function`)

> 一个业务功能归属于一个业务组（多对一）。表名沿用旧实现 `biz_function`，外层加 `sys_` 前缀。

### 5.1 查询业务功能列表

> 列出全部业务功能，支持按 `functionName` / `functionCode` / `bizGroupId` 过滤。

- Endpoint : `GET /api/biz-functions`

- 请求

| 字段           | 类型     | 必填 | 说明                  |
| -------------- | -------- | ---- | --------------------- |
| `page`         | `Int`    | 是   | 当前页码              |
| `size`         | `Int`    | 是   | 每页大小              |
| `functionName` | `String` | 否   | 模糊匹配              |
| `functionCode` | `String` | 否   | 模糊匹配              |
| `bizGroupId`   | `Long`   | 否   | 精确匹配所属业务组 id |

> 示例
> ```http
> ### 查询业务功能列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-function
> ?page=1
> &size=10
> &bizGroupId=1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型                    | 必填 | 说明         |
| ------------ | ----------------------- | ---- | ------------ |
| `success`    | `Boolean`               | 是   | 是否成功     |
| `data`       | `Object`                | 是   | 响应数据     |
| `data.list`  | `List<BizFunctionItem>` | 是   | 业务功能列表 |
| `data.page`  | `Int`                   | 是   | 当前页码     |
| `data.size`  | `Int`                   | 是   | 每页大小     |
| `data.total` | `Long`                  | 是   | 总数         |

**`BizFunctionItem` 字段**：

| 字段           | 类型     | 必填 | 说明          |
| -------------- | -------- | ---- | ------------- |
| `id`           | `Long`   | 是   | 业务功能主键  |
| `bizGroupId`   | `Long`   | 是   | 所属业务组 id |
| `functionCode` | `String` | 是   | 编码          |
| `functionName` | `String` | 是   | 业务功能名称  |
| `createBy`     | `Long`   | 是   | 创建人 id     |
| `createByName` | `String` | 是   | 创建人用户名  |
| `updateBy`     | `Long`   | 是   | 更新人 id     |
| `updateByName` | `String` | 是   | 更新人用户名  |
| `createTime`   | `Date`   | 是   | 创建时间      |
| `updateTime`   | `Date`   | 是   | 更新时间      |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "bizGroupId": 1,
>         "functionCode": "user:query",
>         "functionName": "用户查询",
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "admin",
>         "createTime": "2026-01-01T09:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 5
>   }
> }
> ```

### 5.2 查询业务功能详情

> 根据主键查询单个业务功能。

- Endpoint : `GET /api/biz-functions/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 业务功能主键 |

> 示例
> ```http
> ### 查询业务功能详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-function/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [5.1](#51-查询业务功能列表) 中 `BizFunctionItem`；`data` 即为业务功能对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务功能不存在 |

### 5.3 列出全部业务功能（不分页）

> 一次性返回全部业务功能，主要用于「角色权限绑定」等场景。

- Endpoint : `GET /api/biz-functions/all`

- 请求

无

> 示例
> ```http
> ### 列出全部业务功能
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-functions/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型                    | 必填 | 说明         |
| --------- | ----------------------- | ---- | ------------ |
| `success` | `Boolean`               | 是   | 是否成功     |
| `data`    | `List<BizFunctionItem>` | 是   | 全部业务功能 |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "bizGroupId": 1,
>       "functionCode": "user:query",
>       "functionName": "用户查询",
>       "createBy": 1,
>       "createByName": "system",
>       "updateBy": 1,
>       "updateByName": "admin",
>       "createTime": "2026-01-01T09:00:00+08:00",
>       "updateTime": "2026-08-01T09:00:00+08:00"
>     }
>   ]
> }
> ```

### 5.4 创建业务功能

> 新建一个业务功能，必须绑定到已有的业务组。

- Endpoint : `POST /api/biz-function`

- 请求

| 字段           | 类型     | 必填 | 说明             |
| -------------- | -------- | ---- | ---------------- |
| `functionName` | `String` | 是   | 业务功能名称     |
| `functionCode` | `String` | 是   | 编码（业务唯一） |
| `bizGroupId`   | `Long`   | 是   | 所属业务组 id    |

> 示例
> ```http
> ### 创建业务功能
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/biz-function
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "functionName": "用户删除",
>   "functionCode": "user:delete",
>   "bizGroupId": 1
> }
> ```

- 响应

字段同 [5.1](#51-查询业务功能列表) 中 `BizFunctionItem`；`data` 为新创建的业务功能对象。

- 失败

| `errorCode` | `errorMessage`                         |
| ----------- | -------------------------------------- |
| null        | 业务功能名称、编码和所属业务组不能为空 |
| null        | 业务功能编码已存在                     |

### 5.5 更新业务功能

> 按主键更新业务功能信息（部分字段）。

- Endpoint : `PUT /api/biz-function/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 业务功能主键 |

**请求体**（`Partial<BizFunctionItem>`，`functionCode` 不可更新）

| 字段           | 类型     | 必填 | 说明          |
| -------------- | -------- | ---- | ------------- |
| `functionName` | `String` | 否   | 业务功能名称  |
| `bizGroupId`   | `Long`   | 否   | 所属业务组 id |

> 示例
> ```http
> ### 更新业务功能
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/biz-function/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "functionName": "用户查询（已更新）"
> }
> ```

- 响应

字段同 [5.1](#51-查询业务功能列表) 中 `BizFunctionItem`；`data` 为更新后的业务功能对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务功能不存在 |

### 5.6 删除业务功能

> 根据主键删除业务功能。

- Endpoint : `DELETE /api/biz-function/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 业务功能主键 |

> 示例
> ```http
> ### 删除业务功能
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/biz-function/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型              | 必填 | 说明                 |
| --------- | ----------------- | ---- | -------------------- |
| `success` | `Boolean`         | 是   | 是否成功             |
| `data`    | `BizFunctionItem` | 是   | 被删除的业务功能对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 业务功能不存在 |

---

## 6. 权限管理 (`/api/permission`)

> 权限归属于一个客户端 + 一个业务功能；可通过「角色权限绑定」与角色绑定。

### 6.1 查询权限列表

> 列出全部权限，支持按 `permissionName` / `permissionCode` / `resourceType` / `clientId` / `bizFunctionId` / `parentId` / `status` 过滤。

- Endpoint : `GET /api/permissions`

- 请求

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `page`           | `Int`    | 是   | 当前页码                           |
| `size`           | `Int`    | 是   | 每页大小                           |
| `permissionName` | `String` | 否   | 模糊匹配                           |
| `permissionCode` | `String` | 否   | 模糊匹配                           |
| `resourceType`   | `String` | 否   | `menu` / `button` / `api` / `data` |
| `clientId`       | `Long`   | 否   | 精确匹配所属客户端 id              |
| `bizFunctionId`  | `Long`   | 否   | 精确匹配所属业务功能 id            |
| `parentId`       | `Long`   | 否   | 精确匹配父权限 id（`0` 表示根）    |
| `status`         | `Int`    | 否   | `0` 禁用 / `1` 启用                |

> 示例
> ```http
> ### 查询权限列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/permissions
> ?page=1
> &size=10
> &clientId=1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型               | 必填 | 说明     |
| ------------ | ------------------ | ---- | -------- |
| `success`    | `Boolean`          | 是   | 是否成功 |
| `data`       | `Object`           | 是   | 响应数据 |
| `data.list`  | `List<Permission>` | 是   | 权限列表 |
| `data.page`  | `Int`              | 是   | 当前页码 |
| `data.size`  | `Int`              | 是   | 每页大小 |
| `data.total` | `Long`             | 是   | 总数     |

**`Permission` 字段**：

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `id`             | `Long`   | 是   | 权限主键                           |
| `clientId`       | `Long`   | 是   | 所属客户端 id                      |
| `bizFunctionId`  | `Long`   | 是   | 所属业务功能 id                    |
| `permissionCode` | `String` | 是   | 权限编码（业务唯一）               |
| `permissionName` | `String` | 是   | 权限名称                           |
| `resourceType`   | `String` | 是   | `menu` / `button` / `api` / `data` |
| `parentId`       | `Long`   | 是   | 父权限 id（`0` 表示根）            |
| `path`           | `String` | 否   | 菜单/接口路径                      |
| `sort`           | `Int`    | 是   | 排序值                             |
| `description`    | `String` | 否   | 描述                               |
| `status`         | `Int`    | 是   | `0` 禁用 / `1` 启用                |
| `createBy`       | `Long`   | 是   | 创建人 id                          |
| `createByName`   | `String` | 是   | 创建人用户名                       |
| `updateBy`       | `Long`   | 是   | 更新人 id                          |
| `updateByName`   | `String` | 是   | 更新人用户名                       |
| `createTime`     | `Date`   | 是   | 创建时间                           |
| `updateTime`     | `Date`   | 是   | 更新时间                           |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "clientId": 1,
>         "bizFunctionId": 1,
>         "permissionCode": "user:read",
>         "permissionName": "查看用户",
>         "resourceType": "menu",
>         "parentId": 0,
>         "path": "/api/v1/users",
>         "sort": 1,
>         "description": "用户列表查看权限",
>         "status": 1,
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "admin",
>         "createTime": "2026-01-01T09:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 6
>   }
> }
> ```

### 6.2 查询权限详情

> 根据主键查询单个权限。

- Endpoint : `GET /api/permission/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 权限主键 |

> 示例
> ```http
> ### 查询权限详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/permission/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [6.1](#61-查询权限列表) 中 `Permission`；`data` 即为权限对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 权限不存在     |

### 6.3 列出业务功能下全部权限（不分页）

> 一次性返回指定业务功能下的全部权限，主要用于「角色权限绑定」场景中勾选权限。

- Endpoint : `GET /api/biz-function/:id/permissions`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 业务功能主键 |

> 示例
> ```http
> ### 列出业务功能下全部权限
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/biz-function/1/permissions
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [6.1](#61-查询权限列表) 中 `Permission`；`data` 即为该业务功能下的全部权限列表。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "clientId": 1,
>       "bizFunctionId": 1,
>       "permissionCode": "user:read",
>       "permissionName": "查看用户",
>       "resourceType": "menu",
>       "parentId": 0,
>       "path": "/api/v1/users",
>       "sort": 1,
>       "description": "用户列表查看权限",
>       "status": 1,
>       "createBy": 1,
>       "createByName": "system",
>       "updateBy": 1,
>       "updateByName": "admin",
>       "createTime": "2026-01-01T09:00:00+08:00",
>       "updateTime": "2026-08-01T09:00:00+08:00"
>     }
>   ]
> }
> ```

### 6.4 创建权限

> 新建一个权限，必须绑定到已有的客户端和业务功能。

- Endpoint : `POST /api/permission`

- 请求

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `clientId`       | `Long`   | 是   | 所属客户端 id                      |
| `bizFunctionId`  | `Long`   | 是   | 所属业务功能 id                    |
| `permissionCode` | `String` | 是   | 权限编码（业务唯一）               |
| `permissionName` | `String` | 是   | 权限名称                           |
| `resourceType`   | `String` | 是   | `menu` / `button` / `api` / `data` |
| `parentId`       | `Long`   | 否   | 父权限 id，默认 `0`                |
| `path`           | `String` | 否   | 菜单/接口路径，默认 `''`           |
| `sort`           | `Int`    | 否   | 排序值，默认 `0`                   |
| `description`    | `String` | 否   | 描述，默认 `''`                    |
| `status`         | `Int`    | 否   | 默认 `1`                           |

> 示例
> ```http
> ### 创建权限
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/permission
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "clientId": 1,
>   "bizFunctionId": 1,
>   "permissionCode": "user:write",
>   "permissionName": "编辑用户",
>   "resourceType": "button",
>   "parentId": 0,
>   "path": "/api/v1/user/{id}",
>   "sort": 3,
>   "description": "用户编辑权限"
> }
> ```

- 响应

字段同 [6.1](#61-查询权限列表) 中 `Permission`；`data` 为新创建的权限对象。

- 失败

| `errorCode` | `errorMessage`                                         |
| ----------- | ------------------------------------------------------ |
| null        | 权限编码、名称、类型、所属客户端和所属业务功能不能为空 |
| null        | 权限编码已存在                                         |

### 6.5 更新权限

> 按主键更新权限信息（部分字段）。`id` 不能修改。

- Endpoint : `PUT /api/permission/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 权限主键 |

**请求体**（`Partial<Permission>`）

| 字段             | 类型     | 必填 | 说明            |
| ---------------- | -------- | ---- | --------------- |
| `clientId`       | `Long`   | 否   | 所属客户端 id   |
| `bizFunctionId`  | `Long`   | 否   | 所属业务功能 id |
| `permissionCode` | `String` | 否   | 权限编码        |
| `permissionName` | `String` | 否   | 权限名称        |
| `resourceType`   | `String` | 否   | 类型            |
| `parentId`       | `Long`   | 否   | 父权限 id       |
| `path`           | `String` | 否   | 菜单/接口路径   |
| `sort`           | `Int`    | 否   | 排序值          |
| `description`    | `String` | 否   | 描述            |
| `status`         | `Int`    | 否   | 状态            |

> 示例
> ```http
> ### 更新权限
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/permission/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "description": "用户列表查看权限（已更新）"
> }
> ```

- 响应

字段同 [6.1](#61-查询权限列表) 中 `Permission`；`data` 为更新后的权限对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 权限不存在     |

### 6.6 删除权限

> 根据主键删除权限。

- Endpoint : `DELETE /api/permission/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 权限主键 |

> 示例
> ```http
> ### 删除权限
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/permission/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型         | 必填 | 说明             |
| --------- | ------------ | ---- | ---------------- |
| `success` | `Boolean`    | 是   | 是否成功         |
| `data`    | `Permission` | 是   | 被删除的权限对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 权限不存在     |

### 6.7 下载导入模板

> 下载批量导入用的空白 Excel 模板。模板列固定为：
> `业务功能编码 | 权限标识符 | 权限名称 | 资源类型 | 父级权限标识符 | 排序 | 状态 | 描述`。
> 不包含客户端 ID 列 —— 客户端 ID 由后端按当前登录会话注入。
> 前端下载落地后由用户在 `业务功能编码` 一列填入 `functionCode`（如 `user:query`、`flow:manage`），
> 在 `权限标识符` 一列填入 `<module>:<resourceType>:<action>` 形式的编码（如 `user:menu:view`）。

- Endpoint : `GET /api/permissions/import-template`

- 请求

> 无参数。
>
> 示例
> ```http
> ### 下载导入模板
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/permissions/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                  | 值                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `Content-Type`          | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`                          |
| `Content-Disposition`   | `attachment; filename="permissions-import-template.xlsx"`                                    |

Body 为 xlsx 文件字节流（`Sheet: Permissions`，1 行表头，无示例数据）。

- 失败

| `errorCode` | `errorMessage` | 触发条件                  |
| ----------- | -------------- | ------------------------- |
| `404`       | 模板文件不存在 | 部署遗漏 `public/templates/` 下文件 |

### 6.8 批量导入权限

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的权限编码会被覆盖更新；否则跳过已存在的条目。
> 行级错误（如表头不符、必填项缺失、资源类型不合法、文件内权限编码重复等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/permissions/import`

- 请求

`Content-Type: multipart/form-data`

| 字段               | 类型      | 必填 | 说明                                                                       |
| ------------------ | --------- | ---- | -------------------------------------------------------------------------- |
| `file`             | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析                  |
| `overwriteExisting`| `Boolean` | 否   | 是否覆盖已存在的权限（按 `permissionCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列               | 类型      | 必填 | 约束                                                                                |
| ---------------- | --------- | ---- | ----------------------------------------------------------------------------------- |
| 业务功能编码     | `String`  | 是   | 必须在后端业务功能表里有对应记录，否则视为行级错误                                  |
| 权限标识符       | `String`  | 是   | 业务内唯一；正则 `^[a-z][a-zA-Z0-9:_-]{1,63}$`；约定 `module:resourceType:action` 形态 |
| 权限名称         | `String`  | 是   | —                                                                                   |
| 资源类型         | `String`  | 是   | `menu` / `button` / `api` / `data`（大小写不敏感）                                  |
| 父级权限标识符   | `String`  | 否   | 留空表示顶级；非空时必须能在**本批**或**已存在**权限中找到，否则视为行级错误       |
| 排序             | `Int`     | 否   | 缺省 `0`                                                                            |
| 状态             | `Int`     | 否   | `1` 启用 / `0` 禁用，缺省 `1`                                                       |
| 描述             | `String`  | 否   | —                                                                                   |

> 示例
> ```http
> ### 批量导入权限
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/permissions/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
> 
> ------xxx
> Content-Disposition: form-data; name="file"; filename="permissions.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
> 
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
> 
> true
> ------xxx--
> ```

- 响应

| 字段         | 类型             | 必填 | 说明                                                        |
| ------------ | ---------------- | ---- | ----------------------------------------------------------- |
| `success`    | `Boolean`        | 是   | 是否成功接收并处理                                          |
| `data`       | `ImportResult`   | 是   | 见下表                                                      |

**`ImportResult`**

| 字段         | 类型                                      | 必填 | 说明                                                                                       |
| ------------ | ----------------------------------------- | ---- | ------------------------------------------------------------------------------------------ |
| `imported`   | `Int`                                     | 是   | 新建成功的条数                                                                             |
| `skipped`    | `Int`                                     | 是   | 权限编码已存在且 `overwriteExisting=false`，被跳过的条数                                    |
| `overwritten`| `Int`                                     | 是   | 权限编码已存在且 `overwriteExisting=true`，被覆盖更新的条数                                 |
| `failed`     | `Array<ImportFailure>`                    | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数                   |

**`ImportFailure`**

| 字段             | 类型     | 必填 | 说明                                                                                |
| ---------------- | -------- | ---- | ----------------------------------------------------------------------------------- |
| `row`            | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起），方便用户在原文件中定位                    |
| `permissionCode` | `String` | 是   | 该行的权限编码；若该行无值则为 `-`                                                   |
| `reason`         | `String` | 是   | 错误原因（多个错误以中文分号分隔）                                                  |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 130,
>     "skipped": 2,
>     "overwritten": 0,
>     "failed": [
>       { "row": 17, "permissionCode": "user:menu:viewX", "reason": "权限标识符格式不正确（小写字母开头，1-64 位）" },
>       { "row": 42, "permissionCode": "-", "reason": "业务功能编码必填；权限名称必填" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                                | 触发条件                                                          |
| ----------- | --------------------------------------------- | ----------------------------------------------------------------- |
| `PERM-400`  | 请上传 xlsx 文件                              | `file` 字段缺失或非 `.xlsx`（mock 端按 `fieldname` 校验）         |
| `PERM-400`  | 表头不正确，应为：业务功能编码 \| …           | 文件存在但表头与模板不符，无法继续解析                            |
| `PERM-400`  | 表头不正确，应为：业务功能编码 \| …           | 文件存在但表头与模板不符，无法继续解析                            |

### 6.9 批量校验当前用户的权限码

> 前端把页面上关心的全部 menu / button 码列出来一次性 POST，后端按当前登录用户的角色返回
> `code → boolean` 的 map，用于驱动 `useAccess()` 的布尔对象（参见 `src/access.ts` 与
> `src/access/permissionCodes.ts`）。

- Endpoint : `POST /api/sys-server/permissions/check`

- 请求

| 字段   | 类型        | 必填 | 说明                                                                                |
| ------ | ----------- | ---- | ----------------------------------------------------------------------------------- |
| `codes`| `String[]`  | 是   | 待校验的权限编码数组；建议 ≤ 100 条；超过时分批调用                                |

> 示例
> ```http
> ### 批量校验权限码
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/permissions/check
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: application/json
>
> {
>   "codes": [
>     "user:menu:view",
>     "user:button:create",
>     "permission:menu:view",
>     "permission:button:import"
>   ]
> }
> ```

- 响应

| 字段      | 类型                    | 必填 | 说明                                                                                |
| --------- | ----------------------- | ---- | ----------------------------------------------------------------------------------- |
| `success` | `Boolean`               | 是   | 是否成功处理                                                                        |
| `data`    | `Record<String, Boolean>` | 是   | 请求里每个 code 对应的布尔值；**一定包含请求里的所有 key**，未知码默认 `false`     |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "user:menu:view": true,
>     "user:button:create": false,
>     "permission:menu:view": false,
>     "permission:button:import": false
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` | 触发条件                              |
| ----------- | -------------- | ------------------------------------- |
| `401`       | 未登录         | 当前会话未携带有效凭证（全局拦截）    |

- 说明
  - 未登录返回 `401`，由 `requestErrorConfig` 全局拦截并跳转登录页
  - 返回 map 的 key 集合与请求 `codes` 完全一致；服务端不应擅自增删 key
  - 真实后端应基于 RBAC 表查询；mock 端的角色矩阵见 `mock/permissions.ts`

---

## 7. 角色权限绑定 (`/api/role-permission`)

> 按角色维度覆盖式保存权限集合。

### 7.1 查询角色已绑定权限

> 根据 `roleId` 查询该角色已绑定的权限集合。

- Endpoint : `GET /api/role-permission`

- 请求

| 字段     | 类型   | 必填 | 说明                                            |
| -------- | ------ | ---- | ----------------------------------------------- |
| `roleId` | `Long` | 是   | 角色 id（与 [3.1](#31-查询角色列表) `id` 对齐） |

> 示例
> ```http
> ### 查询角色已绑定权限
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/role-permission
> ?roleId=1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段               | 类型                    | 必填 | 说明     |
| ------------------ | ----------------------- | ---- | -------- |
| `success`          | `Boolean`               | 是   | 是否成功 |
| `data`             | `Object`                | 是   | 响应数据 |
| `data.roleId`      | `Long`                  | 是   | 角色 id  |
| `data.permissions` | `List<BoundPermission>` | 是   | 权限列表 |

**`BoundPermission` 字段**：

| 字段             | 类型     | 必填 | 说明                               |
| ---------------- | -------- | ---- | ---------------------------------- |
| `permissionId`   | `Long`   | 是   | 权限 id                            |
| `permissionName` | `String` | 是   | 权限名称                           |
| `permissionCode` | `String` | 是   | 权限编码                           |
| `permissionType` | `String` | 是   | `menu` / `button` / `api` / `data` |
| `bizFunctionId`  | `Long`   | 是   | 所属业务功能 id                    |

> `bizFunctionName` / `groupName` 由前端在拿到 `bizFunctionId` 后再单独查询 [5.1](#51-查询业务功能列表) 与 [4.1](#41-查询业务组列表) 拼装。  
> 未传 `roleId` 时返回 `{ success: true, data: { roleId: 0, permissions: [] } }`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "roleId": 1,
>     "permissions": [
>       {
>         "permissionId": 1,
>         "permissionName": "查看用户",
>         "permissionCode": "user:read",
>         "permissionType": "menu",
>         "bizFunctionId": 1
>       }
>     ]
>   }
> }
> ```

### 7.2 保存角色权限绑定（覆盖式）

> 覆盖式写入指定角色的权限集合。

- Endpoint : `POST /api/role-permission`

- 请求

| 字段            | 类型     | 必填 | 说明                               |
| --------------- | -------- | ---- | ---------------------------------- |
| `roleId`        | `Long`   | 是   | 角色 id                            |
| `permissionIds` | `Long[]` | 是   | 该角色新的权限 id 集合，覆盖式写入 |

> 示例
> ```http
> ### 保存角色权限绑定
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/role-permission
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "roleId": 1,
>   "permissionIds": [1, 3, 5]
> }
> ```

- 响应

| 字段         | 类型      | 必填 | 说明               |
| ------------ | --------- | ---- | ------------------ |
| `success`    | `Boolean` | 是   | 是否成功           |
| `data`       | `Object`  | 是   | 响应数据           |
| `data.saved` | `Int`     | 是   | 实际写入的权限条数 |

> 仅写入已知权限 id。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "saved": 3
>   }
> }
> ```

---

## 8. 授权管理 (`/api/authorization`)

> 管理「用户 ↔ 角色」多对多绑定。

### 8.1 查询授权列表

> 列出全部授权记录。

- Endpoint : `GET /api/authorization`

- 请求

| 字段       | 类型     | 必填 | 说明         |
| ---------- | -------- | ---- | ------------ |
| `page`     | `Int`    | 是   | 当前页码     |
| `size`     | `Int`    | 是   | 每页大小     |
| `username` | `String` | 否   | 过滤用户名   |
| `roleCode` | `String` | 否   | 过滤角色编码 |

> 示例
> ```http
> ### 查询授权列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/authorization
> ?page=1
> &size=10
> &username=admin
> &roleCode=super_admin
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型                      | 必填 | 说明     |
| ------------ | ------------------------- | ---- | -------- |
| `success`    | `Boolean`                 | 是   | 是否成功 |
| `data`       | `Object`                  | 是   | 响应数据 |
| `data.list`  | `List<AuthorizationItem>` | 是   | 授权列表 |
| `data.page`  | `Int`                     | 是   | 当前页码 |
| `data.size`  | `Int`                     | 是   | 每页大小 |
| `data.total` | `Long`                    | 是   | 总数     |

**`AuthorizationItem` 字段**：

| 字段            | 类型     | 必填 | 说明         |
| --------------- | -------- | ---- | ------------ |
| `id`            | `Long`   | 是   | 授权主键     |
| `userId`        | `Long`   | 是   | 用户 id      |
| `username`      | `String` | 是   | 用户名       |
| `email`         | `String` | 是   | 邮箱         |
| `phone`         | `String` | 否   | 手机号       |
| `roleId`        | `Long`   | 是   | 角色 id      |
| `roleName`      | `String` | 是   | 角色名称     |
| `roleCode`      | `String` | 是   | 角色编码     |
| `remark`        | `String` | 是   | 备注         |
| `grantedBy`     | `Long`   | 是   | 授权人 id    |
| `grantedByName` | `String` | 是   | 授权人用户名 |
| `grantedAt`     | `Date`   | 是   | 授权时间     |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "userId": 1,
>         "username": "admin",
>         "email": "admin@tjava.local",
>         "phone": "13800138000",
>         "roleId": 1,
>         "roleName": "超级管理员",
>         "roleCode": "super_admin",
>         "remark": "系统初始授权",
>         "grantedBy": 1,
>         "grantedByName": "system",
>         "grantedAt": "2026-01-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 4
>   }
> }
> ```

### 8.2 批量新增授权（grant）

> 为多用户 × 多角色批量创建授权，自动去重：同一用户+角色已存在则跳过。

- Endpoint : `POST /api/authorization/grant`

- 请求

| 字段      | 类型     | 必填 | 说明         |
| --------- | -------- | ---- | ------------ |
| `userIds` | `Long[]` | 是   | 用户 id 列表 |
| `roleIds` | `Long[]` | 是   | 角色 id 列表 |
| `remark`  | `String` | 否   | 备注         |

> 示例
> ```http
> ### 批量新增授权
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/authorization/grant
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "userIds": [2, 3],
>   "roleIds": [1, 5],
>   "remark": "批量授予权限"
> }
> ```

- 响应

| 字段           | 类型      | 必填 | 说明                       |
| -------------- | --------- | ---- | -------------------------- |
| `success`      | `Boolean` | 是   | 是否成功                   |
| `data`         | `Object`  | 是   | 响应数据                   |
| `data.created` | `Int`     | 是   | 本次实际新增条数（去重后） |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "created": 4
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| null        | 请至少选择一个用户 |
| null        | 请至少选择一个角色 |

### 8.3 批量解除授权（revoke）

> 根据授权主键批量解除授权。

- Endpoint : `POST /api/authorization/revoke`

- 请求

| 字段  | 类型     | 必填 | 说明                        |
| ----- | -------- | ---- | --------------------------- |
| `ids` | `Long[]` | 是   | `AuthorizationItem.id` 列表 |

> 示例
> ```http
> ### 批量解除授权
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/authorization/revoke
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "ids": [1, 2, 3]
> }
> ```

- 响应

| 字段           | 类型      | 必填 | 说明               |
| -------------- | --------- | ---- | ------------------ |
| `success`      | `Boolean` | 是   | 是否成功           |
| `data`         | `Object`  | 是   | 响应数据           |
| `data.removed` | `Int`     | 是   | 实际删除的授权条数 |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "removed": 3
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| null        | 请至少选择一条授权 |

---

## 9. 客户端管理 (`/api/client`)

> 用于管理 OAuth2 客户端的元信息（如 `web-app`、`mobile-app`）。

### 9.1 查询客户端列表

> 列出全部客户端，支持按 `clientId` / `status` 过滤。

- Endpoint : `GET /api/sys-server/clients`

- 请求

| 字段       | 类型     | 必填 | 说明                |
| ---------- | -------- | ---- | ------------------- |
| `page`     | `Int`    | 是   | 当前页码            |
| `size`     | `Int`    | 是   | 每页大小            |
| `clientId` | `String` | 否   | 模糊匹配            |
| `status`   | `Int`    | 否   | `0` 禁用 / `1` 启用 |

> 示例
> ```http
> ### 查询客户端列表
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/sys-server/clients
> ?page=1
> &size=10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段         | 类型           | 必填 | 说明       |
| ------------ | -------------- | ---- | ---------- |
| `success`    | `Boolean`      | 是   | 是否成功   |
| `data`       | `Object`       | 是   | 响应数据   |
| `data.list`  | `List<Client>` | 是   | 客户端列表 |
| `data.page`  | `Int`          | 是   | 当前页码   |
| `data.size`  | `Int`          | 是   | 每页大小   |
| `data.total` | `Long`         | 是   | 总数       |

**`Client` 字段**：

| 字段                   | 类型     | 必填 | 说明                          |
| ---------------------- | -------- | ---- | ----------------------------- |
| `id`                   | `Long`   | 是   | 客户端主键                    |
| `clientId`             | `String` | 是   | 客户端唯一标识                |
| `clientSecret`         | `String` | 是   | 客户端密钥                    |
| `scope`                | `String` | 否   | 授权范围，逗号分隔的 OAuth2 scope（如 `user:read,order:write`） |
| `authorizedGrantTypes` | `String` | 是   | 逗号分隔的 OAuth2 grant types |
| `redirectUri`          | `String` | 是   | 回调地址，多个用逗号分隔（字段类型 TEXT，最长 20000 字符） |
| `accessTokenValidity`  | `Int`    | 是   | access_token 有效期（秒）     |
| `refreshTokenValidity` | `Int`    | 是   | refresh_token 有效期（秒）    |
| `status`               | `Int`    | 是   | `0` 禁用 / `1` 启用           |
| `createBy`             | `Long`   | 是   | 创建人 id                     |
| `createByName`         | `String` | 是   | 创建人用户名                  |
| `updateBy`             | `Long`   | 是   | 更新人 id                     |
| `updateByName`         | `String` | 是   | 更新人用户名                  |
| `createTime`           | `Date`   | 是   | 创建时间                      |
| `updateTime`           | `Date`   | 是   | 更新时间                      |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "clientId": "web-app",
>         "clientSecret": "secret123",
>         "scope": "user:read,user:write,order:read,order:write",
>         "authorizedGrantTypes": "password,refresh_token,client_credentials",
>         "redirectUri": "https://example.com/callback",
>         "accessTokenValidity": 7200,
>         "refreshTokenValidity": 86400,
>         "status": 1,
>         "createBy": 1,
>         "createByName": "system",
>         "updateBy": 1,
>         "updateByName": "admin",
>         "createTime": "2026-01-15T10:00:00+08:00",
>         "updateTime": "2026-08-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 4
>   }
> }
> ```

### 9.2 查询全部客户端

> 下拉选择用的全量客户端，**扁平数组、不分页**。字段同 [9.1](#91-查询客户端列表) 的 `Client`。
>
> 「菜单管理」页的所属客户端下拉、「角色授权」抽屉的客户端下拉都用这个接口，不要拿分页接口凑。

- Endpoint : `GET /api/sys-server/clients/all`

- 请求

无

> 示例
> ```http
> ### 查询全部客户端
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/clients/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为客户端数组。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "clientId": "admin-console",
>       "clientSecret": "{noop}$2a$10$...",
>       "scope": "openid,read,write",
>       "authorizedGrantTypes": "authorization_code,refresh_token,client_credentials",
>       "redirectUri": "https://www.myservice.xin/api/login/oauth2/code/admin-console",
>       "accessTokenValidity": 3600,
>       "refreshTokenValidity": 86400,
>       "status": 1,
>       "createBy": 1,
>       "createByName": "system",
>       "updateBy": 1,
>       "updateByName": "admin",
>       "createTime": "2026-01-15T10:00:00+08:00",
>       "updateTime": "2026-08-01T09:00:00+08:00"
>     }
>   ]
> }
> ```

### 9.3 查询客户端详情

> 根据主键查询单个客户端。

- Endpoint : `GET /api/client/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 客户端主键 |

> 示例
> ```http
> ### 查询客户端详情
> @host = http://auth.tjava.com
> 
> GET {{host}}/api/client/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

字段同 [9.1](#91-查询客户端列表) 中 `Client`；`data` 即为客户端对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 客户端不存在   |

### 9.4 创建客户端

> 新建一个 OAuth2 客户端。`clientSecret` 由前端「生成」按钮随机生成 16 位后传入。

- Endpoint : `POST /api/client`

- 请求

| 字段                   | 类型     | 必填 | 说明                                     |
| ---------------------- | -------- | ---- | ---------------------------------------- |
| `clientId`             | `String` | 是   | 客户端唯一标识                           |
| `clientSecret`         | `String` | 否   | 客户端密钥；新建时由前端随机生成 16 位   |
| `scope`                | `String` | 否   | 授权范围，逗号分隔的 scope，默认 `''`     |
| `authorizedGrantTypes` | `String` | 是   | 逗号分隔的 OAuth2 grant types            |
| `redirectUri`          | `String` | 否   | 回调地址，多个用逗号分隔，默认 `''`，最长 20000 字符 |
| `accessTokenValidity`  | `Int`    | 否   | access_token 有效期（秒），默认 `7200`   |
| `refreshTokenValidity` | `Int`    | 否   | refresh_token 有效期（秒），默认 `86400` |
| `status`               | `Int`    | 否   | `0` 禁用 / `1` 启用，默认 `1`            |

> 示例
> ```http
> ### 创建客户端
> @host = http://auth.tjava.com
> 
> POST {{host}}/api/client
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "clientId": "mobile-app",
>   "clientSecret": "Ab12Cd34Ef56Gh78",
>   "authorizedGrantTypes": "password,refresh_token",
>   "redirectUri": "",
>   "accessTokenValidity": 7200,
>   "refreshTokenValidity": 86400
> }
> ```

- 响应

字段同 [9.1](#91-查询客户端列表) 中 `Client`；`data` 为新创建的客户端对象。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| null        | 客户端ID和授权类型不能为空 |
| null        | 客户端ID已存在             |

### 9.5 更新客户端

> 按主键更新客户端信息（部分字段）。「重置密码」流程通过此端点回写新生成的 `clientSecret`，故服务端需允许部分字段更新。

- Endpoint : `PUT /api/client/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 客户端主键 |

**请求体**（`Partial<Client>`）

| 字段                   | 类型     | 必填 | 说明                         |
| ---------------------- | -------- | ---- | ---------------------------- |
| `clientId`             | `String` | 否   | 客户端唯一标识               |
| `clientSecret`         | `String` | 否   | 客户端密钥（重置密码时必填） |
| `scope`                | `String` | 否   | 授权范围                     |
| `authorizedGrantTypes` | `String` | 否   | OAuth2 grant types           |
| `redirectUri`          | `String` | 否   | 回调地址，多个用逗号分隔，最长 20000 字符 |
| `accessTokenValidity`  | `Int`    | 否   | access_token 有效期（秒）    |
| `refreshTokenValidity` | `Int`    | 否   | refresh_token 有效期（秒）   |
| `status`               | `Int`    | 否   | 状态                         |

> 示例
> ```http
> ### 更新客户端
> @host = http://auth.tjava.com
> 
> PUT {{host}}/api/client/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> 
> {
>   "redirectUri": "https://new.example.com/callback"
> }
> ```

- 响应

字段同 [9.1](#91-查询客户端列表) 中 `Client`；`data` 为更新后的客户端对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 客户端不存在   |

### 9.6 删除客户端

> 根据主键删除客户端。

- Endpoint : `DELETE /api/client/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 客户端主键 |

> 示例
> ```http
> ### 删除客户端
> @host = http://auth.tjava.com
> 
> DELETE {{host}}/api/client/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型      | 必填 | 说明               |
| --------- | --------- | ---- | ------------------ |
| `success` | `Boolean` | 是   | 是否成功           |
| `data`    | `Client`  | 是   | 被删除的客户端对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 客户端不存在   |

## 10. 部门管理 (`/api/department`)

> 以树形结构维护组织部门，支持任意层级的父子关系；通过 `parentId=0` 表示顶级。

### 10.1 查询部门详情

> 根据主键查询部门详情。

- Endpoint : `GET /api/department/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 部门主键 |

> 示例
> ```http
> ### 查询部门详情
> @host = http://auth.tjava.com
>
> GET {{host}}/api/department/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为部门对象：

| 字段             | 类型     | 说明                                 |
| ---------------- | -------- | ------------------------------------ |
| `id`             | `Long`   | 部门主键                             |
| `parentId`       | `Long`   | 父部门 id（`0` 表示顶级）            |
| `deptName`       | `String` | 部门名称                             |
| `deptCode`       | `String` | 部门编码（全局唯一）                 |
| `sort`           | `Long`   | 同级排序值，越小越靠前               |
| `leaderUserId`   | `Long`   | 部门负责人 userId；不设可为空        |
| `leaderUserName` | `String` | 部门负责人用户名（冗余字段，仅展示） |
| `createBy`       | `Long`   | 创建人 id                            |
| `createByName`   | `String` | 创建人用户名                         |
| `updateBy`       | `Long`   | 更新人 id                            |
| `updateByName`   | `String` | 更新人用户名                         |
| `createTime`     | `Date`   | 创建时间                             |
| `updateTime`     | `Date`   | 更新时间                             |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 1,
>     "parentId": 0,
>     "deptName": "总公司",
>     "deptCode": "ROOT",
>     "sort": 1,
>     "leaderUserId": 1,
>     "leaderUserName": "admin",
>     "createBy": 1,
>     "createByName": "system",
>     "updateBy": 1,
>     "updateByName": "system",
>     "createTime": "2026-01-01T09:00:00+08:00",
>     "updateTime": "2026-08-01T09:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| DEPT-404    | 部门不存在     |

### 10.2 查询部门树

> 一次性返回整棵部门树（含 `children` 嵌套），是部门管理页的主读取接口。

- Endpoint : `GET /api/departments/tree`

- 请求

无

> 示例
> ```http
> ### 查询部门树
> @host = http://auth.tjava.com
>
> GET {{host}}/api/departments/tree
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为部门树根节点数组。每个节点字段同 [10.1](#101-查询部门详情) 响应中的 `data` 字段，并新增 `children: List<DepartmentNode>` 嵌套字段。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1, "parentId": 0, "deptName": "总公司", "deptCode": "ROOT",
>       "sort": 1, "leaderUserId": 1, "leaderUserName": "admin",
>       "children": [
>         {
>           "id": 2, "parentId": 1, "deptName": "研发中心", "deptCode": "RND",
>           "sort": 1, "leaderUserId": 3, "leaderUserName": "zhangsan",
>           "children": [
>             { "id": 4, "parentId": 2, "deptName": "前端组", "deptCode": "RND_FE",
>               "sort": 1, "leaderUserId": 5, "leaderUserName": "wangwu", "children": [] }
>           ]
>         }
>       ]
>     }
>   ]
> }
> ```

### 10.3 创建部门

> 新建一个部门；`parentId` 缺省或为 `0` 时表示顶级。

- Endpoint : `POST /api/department`

- 请求

`Content-Type: application/json`

| 字段           | 类型     | 必填 | 说明                                    |
| -------------- | -------- | ---- | --------------------------------------- |
| `parentId`     | `Long`   | 否   | 父部门 id；`0` 或省略表示顶级，默认 `0` |
| `deptName`     | `String` | 是   | 部门名称                                |
| `deptCode`     | `String` | 是   | 部门编码（全局唯一）                    |
| `sort`         | `Long`   | 否   | 同级排序值，越小越靠前，默认 `0`        |
| `leaderUserId` | `Long`   | 否   | 部门负责人 userId                       |

服务端生成字段：`id`、`leaderUserName`、`createBy`、`createByName`、`updateBy`、`updateByName`、`createTime`、`updateTime`。

> 示例
> ```http
> ### 创建部门
> @host = http://auth.tjava.com
>
> POST {{host}}/api/department
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "parentId": 2,
>   "deptName": "测试组",
>   "deptCode": "RND_QA",
>   "sort": 4,
>   "leaderUserId": 3
> }
> ```

- 响应

`data` 为新建部门对象，字段同 [10.1](#101-查询部门详情) 响应中的 `data`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 8,
>     "parentId": 2,
>     "deptName": "测试组",
>     "deptCode": "RND_QA",
>     "sort": 4,
>     "leaderUserId": 3,
>     "leaderUserName": "zhangsan",
>     "createBy": 1,
>     "createByName": "admin",
>     "updateBy": 1,
>     "updateByName": "admin",
>     "createTime": "2026-08-07T10:00:00+08:00",
>     "updateTime": "2026-08-07T10:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`         |
| ----------- | ---------------------- |
| null        | 部门名称和编码不能为空 |
| null        | 父部门不存在           |
| null        | 部门编码已存在         |

### 10.4 更新部门

> 更新部门基本信息；`id` 与服务端生成的审计字段不可修改。

- Endpoint : `PUT /api/department/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 部门主键 |

**Body**（`Content-Type: application/json`，按需提供任意子集）

| 字段           | 类型     | 必填 | 说明                      |
| -------------- | -------- | ---- | ------------------------- |
| `parentId`     | `Long`   | 否   | 父部门 id（`0` 表示顶级） |
| `deptName`     | `String` | 否   | 部门名称                  |
| `sort`         | `Long`   | 否   | 同级排序值，越小越靠前    |
| `leaderUserId` | `Long`   | 否   | 部门负责人 userId         |

`deptCode` / `leaderUserName` / `id` 与服务端审计字段不可修改。

> 示例
> ```http
> ### 更新部门
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/department/4
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "deptName": "前端研发组"
> }
> ```

- 响应

`data` 为更新后的部门对象，字段同 [10.1](#101-查询部门详情) 响应中的 `data`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 4,
>     "parentId": 2,
>     "deptName": "前端研发组",
>     "deptCode": "RND_FE",
>     "sort": 1,
>     "leaderUserId": 5,
>     "leaderUserName": "wangwu",
>     "createBy": 1,
>     "createByName": "admin",
>     "updateBy": 1,
>     "updateByName": "admin",
>     "createTime": "2026-04-05T11:15:00+08:00",
>     "updateTime": "2026-08-07T10:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 部门不存在     |
| null        | 父部门不存在   |

### 10.5 删除部门

> 根据主键删除部门；存在子部门时不允许删除。

- Endpoint : `DELETE /api/department/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 部门主键 |

> 示例
> ```http
> ### 删除部门
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/department/4
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型      | 必填 | 说明                                                               |
| --------- | --------- | ---- | ------------------------------------------------------------------ |
| `success` | `Boolean` | 是   | 是否成功                                                           |
| `data`    | `Object`  | 是   | 被删除的部门对象，字段同 [10.1](#101-查询部门详情) 响应中的 `data` |

- 失败

| `errorCode` | `errorMessage`         |
| ----------- | ---------------------- |
| null        | 部门不存在             |
| null        | 部门存在下级，无法删除 |

## 11. 流程管理 (`/api/bpm-server/flow`)

> 维护 BPMN 2.0 流程定义。本章接口挂在 `/bpm` 前缀下（网关按前缀路由到 BPM 服务），前端调用形如 `/api/bpm-server/flow/...`。
>
> 系统采用「主从双表」模型：
>
> - **主记录 `FlowDefinition`**：按 `flowKey` 唯一标识一个流程；持有「当前生效版本号」`latestVersion` 与最近一次部署时间 `lastDeployedAt`（均为冗余字段，便于列表展示）。
> - **版本记录 `FlowVersion`**：同一 `flowKey` 下可存在多条版本（按 `version` 升序），每条版本各自拥有独立的 BPMN XML 与状态机。版本没有名称字段，只有 `description`（版本描述，默认取主记录的 `description`）。
>
> 状态机：`0 草稿 → 1 已部署 → 2 挂起`，并支持 `2 → 1` 反向激活。
>
> 关键不变量：
>
> - 若最新版本状态为 `草稿`，禁止新建/复制版本。
> - 仅 `草稿` 版本可被编辑 XML 与部署。
> - 版本描述是纯标签（不改 BPMN XML、不影响已发起的流程实例），**任意状态**的版本都可改。
> - 仅「最新已部署版本」可被挂起；仅「最新挂起版本」可被激活。
> - 新版本号 = 该主记录下**已有最大版本号 + 1**（不是 `latestVersion + 1`）。
> - `latestVersion` = **当前生效（已部署）版本**中版本号最大的一条；一个生效版本都没有时为 `null`（此时该流程不可发起）。

### 公共资源

#### `FlowDefinition`

| 字段             | 类型     | 说明                                                           |
| ---------------- | -------- | -------------------------------------------------------------- |
| `id`             | `Long`   | 主记录主键                                                     |
| `flowKey`        | `String` | 流程编码（全局唯一，仅允许小写字母、数字、`. _ -`，长度 1-50） |
| `name`           | `String` | 流程名称                                                       |
| `category`       | `String` | 流程分类                                                       |
| `description`    | `String` | 描述（可选）                                                   |
| `latestVersion`  | `Long`   | 当前生效（已部署）的最新版本号，冗余存储；没有生效版本时为 `null` |
| `lastDeployedAt` | `Date`   | 最近一次成功部署时间（从未部署时缺省），冗余存储               |
| `createBy`       | `Long`   | 创建人 id                                                      |
| `createByName`   | `String` | 创建人用户名                                                   |
| `updateBy`       | `Long`   | 更新人 id                                                      |
| `updateByName`   | `String` | 更新人用户名                                                   |
| `createTime`     | `Date`   | 创建时间                                                       |
| `updateTime`     | `Date`   | 更新时间                                                       |

#### `FlowVersion`

| 字段           | 类型      | 说明                                     |
| -------------- | --------- | ---------------------------------------- |
| `id`           | `Long`    | 版本主键                                 |
| `definitionId` | `Long`    | 关联的主记录 id                          |
| `version`      | `Long`    | 版本号（同一主记录内从 1 自增）          |
| `description`  | `String`  | 版本描述（默认取主记录 description），可缺省 |
| `initialFormId` | `Long`   | 初始表单 id（该版本下的表单），没有为 `null` |
| `initialFormName` | `String` | 初始表单名称（按 `initialFormId` 关联回填），没有为 `null` |
| `status`       | `Integer` | 状态（`0` 草稿 / `1` 已部署 / `2` 挂起） |
| `bpmnXml`      | `String`  | BPMN 2.0 XML 字符串                      |
| `deployedAt`   | `Date`    | 最近一次部署时间（草稿或挂起时缺省）     |
| `suspendedAt`  | `Date`    | 最近一次挂起时间（未挂起时缺省）         |
| `createBy`     | `Long`    | 创建人 id                                |
| `createByName` | `String`  | 创建人用户名                             |
| `updateBy`     | `Long`    | 更新人 id                                |
| `updateByName` | `String`  | 更新人用户名                             |
| `createTime`   | `Date`    | 创建时间                                 |
| `updateTime`   | `Date`    | 更新时间                                 |

#### 版本状态枚举

| 取值 | 名称   | 说明                               |
| ---- | ------ | ---------------------------------- |
| `0`  | 草稿   | 初始状态；可编辑 XML、可部署       |
| `1`  | 已部署 | 已生效；可挂起（仅最新已部署版本） |
| `2`  | 挂起   | 已暂停；可激活（仅最新挂起版本）   |

### 11.1 查询流程定义列表

> 分页 + 过滤查询流程定义（主记录）。

- Endpoint : `GET /api/bpm-server/flow/definitions`

- 请求

**Query 参数**

| 字段       | 类型     | 必填 | 说明                 |
| ---------- | -------- | ---- | -------------------- |
| `page`     | `Long`   | 否   | 页码，默认 `1`       |
| `size`     | `Long`   | 否   | 每页条数，默认 `10`  |
| `name`     | `String` | 否   | 流程名称（模糊匹配） |
| `flowKey`  | `String` | 否   | 流程编码（模糊匹配） |
| `category` | `String` | 否   | 分类（精确匹配）     |

> 示例
> ```http
> ### 查询流程定义列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/bpm-server/flow/definitions?page=1&size=10&category=人事
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 结构：

| 字段    | 类型               | 说明                             |
| ------- | ------------------ | -------------------------------- |
| `list`  | `FlowDefinition[]` | 流程定义数组，字段见上文公共资源 |
| `page`  | `Long`             | 当前页码                         |
| `size`  | `Long`             | 每页条数                         |
| `total` | `Long`             | 总记录数                         |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 1,
>         "flowKey": "leave-approval",
>         "name": "请假审批",
>         "category": "人事",
>         "description": "员工请假流程",
>         "latestVersion": 1,
>         "lastDeployedAt": "2026-07-10T09:00:00+08:00",
>         "createBy": 1,
>         "createByName": "admin",
>         "updateBy": 1,
>         "updateByName": "admin",
>         "createTime": "2026-07-01T09:00:00+08:00",
>         "updateTime": "2026-07-10T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 2
>   }
> }
> ```

### 11.2 查询流程定义详情

- Endpoint : `GET /api/bpm-server/flow/definition/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 主记录主键 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/definition/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `FlowDefinition` 对象，字段见上文公共资源。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 流程不存在     |

### 11.3 创建流程定义

> 创建主记录的同时自动初始化 `v1` 草稿版本（`status=0`，内置空 BPMN XML）。

- Endpoint : `POST /api/bpm-server/flow/definition`

- 请求

**请求体**

| 字段          | 类型     | 必填 | 说明               |
| ------------- | -------- | ---- | ------------------ |
| `flowKey`     | `String` | 是   | 流程编码，全局唯一 |
| `name`        | `String` | 是   | 流程名称           |
| `category`    | `String` | 是   | 流程分类           |
| `description` | `String` | 否   | 描述               |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/definition
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "flowKey": "leave-approval",
>   "name": "请假审批",
>   "category": "人事",
>   "description": "员工请假流程"
> }
> ```

- 响应

`data` 为新建的 `FlowDefinition` 对象，其中 `latestVersion=null`（刚创建只有 v1 草稿，没有任何生效版本）。

- 失败

| `errorCode` | `errorMessage`               |
| ----------- | ---------------------------- |
| null        | 流程编码、名称、分类不能为空 |
| null        | 流程编码已存在               |

### 11.4 更新流程定义

> 仅更新主记录元数据；不影响版本记录与 XML。

- Endpoint : `PUT /api/bpm-server/flow/definition/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 主记录主键 |

**请求体**

| 字段          | 类型     | 必填 | 说明     |
| ------------- | -------- | ---- | -------- |
| `name`        | `String` | 否   | 流程名称 |
| `category`    | `String` | 否   | 流程分类 |
| `description` | `String` | 否   | 描述     |

> 示例
> ```http
> PUT {{host}}/api/bpm-server/flow/definition/1
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "name": "请假审批 v2",
>   "category": "人事",
>   "description": "员工请假流程（更新）"
> }
> ```

- 响应

`data` 为更新后的 `FlowDefinition` 对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 流程不存在     |

### 11.5 删除流程定义

> 有版本记录的情况下不能删除。

- Endpoint : `DELETE /api/bpm-server/flow/definition/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 主记录主键 |

> 示例
> ```http
> DELETE {{host}}/api/bpm-server/flow/definition/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型             | 说明               |
| --------- | ---------------- | ------------------ |
| `success` | `Boolean`        | 是否成功           |
| `data`    | `FlowDefinition` | 被删除的主记录对象 |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 流程不存在     |

### 11.6 查询版本列表

> 查询某个流程定义下的全部版本记录，按 `version` 降序返回。

- Endpoint : `GET /api/bpm-server/flow/definition/:id/versions`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 主记录主键 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/definition/1/versions
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `FlowVersion[]`（按 `version` 降序），字段见上文公共资源。

> 每条版本记录都带 `initialFormName`（初始表单名称，按 `initialFormId` 关联回填），前端版本列表直接展示该字段，避免二次请求。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 流程不存在     |

### 11.7 新建版本（基于最新）

> 基于最新版本（最高 `version`）的 `bpmnXml` 创建新草稿（`status=0`，新版本号 = 该主记录下已有最大版本号 + 1）。

- Endpoint : `POST /api/bpm-server/flow/definition/:id/version`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明       |
| ---- | ------ | ---- | ---------- |
| `id` | `Long` | 是   | 主记录主键 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/definition/1/version
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为新建的 `FlowVersion` 对象，`status=0`，`version = 该主记录下已有最大版本号 + 1`，`description` 取主记录的 `description`。

- 失败

| `errorCode` | `errorMessage`                                           |
| ----------- | -------------------------------------------------------- |
| null        | 流程不存在                                               |
| null        | 存在未发布的草稿版本, 请先发布或删除该草稿后再创建新版本 |

### 11.8 复制版本

> 基于指定版本的 `bpmnXml` 创建新草稿（`status=0`，新版本号 = 该主记录下已有最大版本号 + 1）。

- Endpoint : `POST /api/bpm-server/flow/version/:id/copy`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/version/10/copy
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为新建的 `FlowVersion` 对象。

- 失败

| `errorCode` | `errorMessage`                                           |
| ----------- | -------------------------------------------------------- |
| null        | 版本不存在                                               |
| null        | 存在未发布的草稿版本, 请先发布或删除该草稿后再创建新版本 |

### 11.9 查询版本详情

- Endpoint : `GET /api/bpm-server/flow/version/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/version/10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `FlowVersion` 对象。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 版本不存在     |

### 11.10 查询版本 XML

- Endpoint : `GET /api/bpm-server/flow/version/:id/xml`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/version/10/xml
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data`：

| 字段      | 类型     | 说明                |
| --------- | -------- | ------------------- |
| `bpmnXml` | `String` | BPMN 2.0 XML 字符串 |
| `version` | `Long`   | 版本号              |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "bpmnXml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?><bpmn:definitions ...></bpmn:definitions>",
>     "version": 1
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| null        | 版本不存在     |

### 11.11 保存版本 XML

> 用新的 BPMN 2.0 XML 覆盖当前版本；仅 `status=0`（草稿）允许保存。保存成功后将 `updateTime`/`updateBy` 字段刷新；**不**变更 `version` 与 `status`。

- Endpoint : `PUT /api/bpm-server/flow/version/:id/xml`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

**请求体**

| 字段      | 类型     | 必填 | 说明                |
| --------- | -------- | ---- | ------------------- |
| `bpmnXml` | `String` | 是   | BPMN 2.0 XML 字符串 |

> 示例
> ```http
> PUT {{host}}/api/bpm-server/flow/version/10/xml
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "bpmnXml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?><bpmn:definitions ...></bpmn:definitions>"
> }
> ```

> **流转条件**：设计器里选中「网关发出的连线」可以填「流转条件」，写进 BPMN 2.0 标准的 `<conditionExpression>` 标签（`<bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">${...}</bpmn:conditionExpression>`），后端运行时按这个表达式决定走不走这条分支。表达式里可以引用流程变量（如表单字段、`${approved == true}`）；清空表达式则不写这个标签，按默认流转处理。
>
> **默认分支**：同一面板上还有一个「默认分支」勾选框，勾上后不是写在连线上，而是写到网关自己的 `default` 属性上（`<bpmn:exclusiveGateway default="Flow_x" />`）—— 一个网关只有一个 `default`，勾了新分支旧分支自动落选。默认分支不参与条件求值（其它分支条件都不满足时才走它），所以勾选后不再允许填表达式，已填的表达式会被清掉。

- 响应

`data` 为更新后的 `FlowVersion` 对象。

- 失败

| `errorCode` | `errorMessage`               |
| ----------- | ---------------------------- |
| null        | 版本不存在                   |
| null        | 该版本已部署或挂起, 不可编辑 |
| null        | BPMN XML 不合法              |

### 11.12 部署版本

> `草稿 → 已部署`（`status: 0 → 1`），并写入 `deployedAt`。同步刷新主记录的 `lastDeployedAt`，并把 `latestVersion` 指向当前生效（已部署）的最新版本号。

- Endpoint : `POST /api/bpm-server/flow/version/:id/deploy`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/version/10/deploy
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为部署后的 `FlowVersion` 对象。

- 失败

| `errorCode` | `errorMessage`   |
| ----------- | ---------------- |
| null        | 版本不存在       |
| null        | 仅草稿版本可部署 |

### 11.13 挂起版本

> `已部署 → 挂起`（`status: 1 → 2`）。仅「最新已部署版本」可被挂起；其他已部署版本不允许此操作。挂起后 `latestVersion` 重新指向剩余的生效版本；一个生效版本都不剩时置 `null`。

- Endpoint : `POST /api/bpm-server/flow/version/:id/suspend`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/version/10/suspend
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为挂起后的 `FlowVersion` 对象，其中 `suspendedAt` 已写入。

- 失败

| `errorCode` | `errorMessage`         |
| ----------- | ---------------------- |
| null        | 版本不存在             |
| null        | 仅已部署版本可挂起     |
| null        | 仅最新已部署版本可挂起 |

### 11.14 激活版本

> `挂起 → 已部署`（`status: 2 → 1`），清空 `suspendedAt`。仅「最新挂起版本」可被激活。激活后 `latestVersion` 指向当前生效（已部署）的最新版本号。

- Endpoint : `POST /api/bpm-server/flow/version/:id/activate`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/version/10/activate
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为激活后的 `FlowVersion` 对象。

- 失败

| `errorCode` | `errorMessage`       |
| ----------- | -------------------- |
| null        | 版本不存在           |
| null        | 仅挂起版本可激活     |
| null        | 仅最新挂起版本可激活 |

### 11.15 删除版本

> 仅「草稿版本」可删除（`status === 0`）。已部署 / 挂起的版本不允许直接删除

- Endpoint : `DELETE /api/bpm-server/flow/version/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

> 示例
> ```http
> DELETE {{host}}/api/bpm-server/flow/version/10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的 `FlowVersion` 对象。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 10,
>     "definitionId": 1,
>     "version": 3,
>     "description": "v3 草稿",
>     "status": 0,
>     "createdAt": "2026-08-15T11:00:00+08:00",
>     "createdBy": 1
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| FLOW-404    | 版本不存在         |
| FLOW-400    | 仅草稿版本可删除   |

### 11.16 更新版本信息

> 版本描述与初始表单是纯标签：只改 `description`、`initialFormId` 与 `updateTime`/`updateBy`，**不**变更 `version` 与 `status`，也不动 BPMN XML。
> 因为不影响流程定义本身，**任意状态**（草稿 / 已部署 / 挂起）的版本都可改 —— 与「仅草稿可编辑 XML」的规则不同。
> 权限码：`bpm:api:version-update`；前端按钮权限：`bpm:btn:edit-version`。

- Endpoint : `PUT /api/bpm-server/flow/version/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 版本主键 |

**请求体**

| 字段           | 类型                | 必填 | 说明                             |
| -------------- | ------------------- | ---- | -------------------------------- |
| `description`  | `String`            | 否   | 版本描述；不传或传空等于清空描述 |
| `initialFormId` | `Long` / `null`     | 否   | 初始表单 id（必须是该版本下的表单）；传 `null` 等于清空 |

> 示例
> ```http
> PUT {{host}}/api/bpm-server/flow/version/10
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "description": "员工请假流程：提交申请 → 主管审批 → 结束",
>   "initialFormId": 1
> }
> ```

- 响应

`data` 为更新后的 `FlowVersion` 对象。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 10,
>     "definitionId": 1,
>     "version": 1,
>     "description": "员工请假流程：提交申请 → 主管审批 → 结束",
>     "initialFormId": 1,
>     "initialFormName": "请假申请单",
>     "status": 1,
>     "createTime": "2026-08-15T11:00:00+08:00",
>     "updateTime": "2026-08-16T09:30:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| FLOW-404    | 版本不存在     |
| FLOW-400    | 初始表单不属于当前版本 |

## 12. 表单管理 (`/api/form`)

> 一个流程版本 (`FlowVersion`) 下可以挂多个表单（如请假流程的「申请单」「审批意见单」）。本节承载表单的元数据 CRUD；表单 schema 由表单设计器维护（本次未持久化）。

### 公共资源

#### `FormItem`

| 字段          | 类型                | 必填 | 说明                                                    |
| ------------- | ------------------- | ---- | ------------------------------------------------------- |
| `id`          | `Long`              | 是   | 表单主键                                                |
| `formKey`     | `String`            | 是   | 业务唯一编码（小写字母/数字/点/短横线/下划线，1-50 字符） |
| `name`        | `String`            | 是   | 表单名称                                                |
| `description` | `String`            | 否   | 表单描述                                                |
| `flowId`      | `Long`              | 是   | 关联 `FlowDefinition.id`                                |
| `versionId`   | `Long`              | 是   | 关联 `FlowVersion.id`                                   |
| `formSchema`  | `String`            | 否   | 表单设计器产出的 schema JSON 字符串                     |
| `createBy`    | `Long`              | 是   | 创建人 ID                                               |
| `createByName`| `String`            | 是   | 创建人姓名                                              |
| `updateBy`    | `Long`              | 是   | 更新人 ID                                               |
| `updateByName`| `String`            | 是   | 更新人姓名                                              |
| `createTime`  | `String` (ISO-8601)  | 是   | 创建时间                                                |
| `updateTime`  | `String` (ISO-8601)  | 是   | 更新时间                                                |

### 12.1 查询表单列表

> 列出指定流程版本下的表单（分页）。

- Endpoint : `GET /api/bpm-server/flow/:flowId/version/:versionId/forms`

- 请求

**路径参数**

| 字段        | 类型   | 必填 | 说明                |
| ----------- | ------ | ---- | ------------------- |
| `flowId`    | `Long` | 是   | 流程定义主键        |
| `versionId` | `Long` | 是   | 流程版本主键        |

**Query 参数**

| 字段   | 类型  | 必填 | 默认值 | 说明              |
| ------ | ----- | ---- | ------ | ----------------- |
| `page` | `int` | 否   | `1`    | 页码（从 1 开始） |
| `size` | `int` | 否   | `10`   | 每页条数          |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/1/version/2/forms?page=1&size=10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

```json
{
  "success": true,
  "data": {
    "list": [ { "id": 1, "key": "leave_request", "name": "请假申请单", "...": "..." } ],
    "page": 1,
    "size": 10,
    "total": 2
  }
}
```

### 12.1.1 查询表单列表（全量，不分页）

> 返回指定流程版本下的全部表单。专供节点配置面板的「表单 Key」下拉使用 —— 节点配置场景下表单量很小，全量返回避免前端处理分页/搜索边界。

- Endpoint : `GET /api/bpm-server/flow/:flowId/version/:versionId/forms/all`

- 请求

**路径参数**

| 字段        | 类型   | 必填 | 说明         |
| ----------- | ------ | ---- | ------------ |
| `flowId`    | `Long` | 是   | 流程定义主键 |
| `versionId` | `Long` | 是   | 流程版本主键 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/flow/1/version/2/forms/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

直接返回 `FormItem[]`，无分页包装：

```json
{
  "success": true,
  "data": [
    { "id": 1, "formKey": "leave_request", "name": "请假申请单", "...": "..." },
    { "id": 2, "formKey": "leave_approval_opinion", "name": "审批意见单", "...": "..." }
  ]
}
```

### 12.2 查询表单详情

- Endpoint : `GET /api/form/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 表单主键 |

> 示例
> ```http
> GET {{host}}/api/form/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `FormItem` 对象；表单不存在时 `success: false, data: null`。

### 12.3 创建表单

> 在指定流程版本下创建新表单。

- Endpoint : `POST /api/bpm-server/flow/:flowId/version/:versionId/form`

- 请求

**路径参数**

| 字段        | 类型   | 必填 | 说明         |
| ----------- | ------ | ---- | ------------ |
| `flowId`    | `Long` | 是   | 流程定义主键 |
| `versionId` | `Long` | 是   | 流程版本主键 |

**Body**

| 字段          | 类型     | 必填 | 说明                                |
| ------------- | -------- | ---- | ----------------------------------- |
| `formKey`     | `String` | 是   | 业务唯一编码（正则：^[a-z0-9._-]{1,50}$） |
| `name`        | `String` | 是   | 表单名称                            |
| `description` | `String` | 否   | 表单描述                            |

> 示例
> ```http
> POST {{host}}/api/bpm-server/flow/1/version/2/form
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "formKey": "expense_request",
>   "name": "报销申请单",
>   "description": "员工报销申请表单"
> }
> ```

- 响应

`data` 为新建的 `FormItem` 对象。

### 12.4 更新表单

> 仅更新 `formKey` / `name` / `description` 三个元数据字段（schema 编辑走设计器，不经此接口）。

- Endpoint : `PUT /api/form/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 表单主键 |

**Body**（任意字段可缺省）

| 字段          | 类型     | 必填 | 说明                                |
| ------------- | -------- | ---- | ----------------------------------- |
| `formKey`     | `String` | 否   | 业务唯一编码（正则：^[a-z0-9._-]{1,50}$） |
| `name`        | `String` | 否   | 表单名称                            |
| `description` | `String` | 否   | 表单描述                            |

> 示例
> ```http
> PUT {{host}}/api/form/1
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "name": "请假申请单 v2",
>   "description": "新增附件上传字段"
> }
> ```

- 响应

`data` 为更新后的 `FormItem` 对象。

### 12.5 删除表单

- Endpoint : `DELETE /api/form/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 表单主键 |

> 示例
> ```http
> DELETE {{host}}/api/form/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

```json
{ "success": true, "data": null }
```

### 12.6 保存表单 schema

> 仅保存表单设计器（qiankun-form-designer）产出的 **formily schema**，整体结构为 `{ form, schema }`：
>
> - `form`：表单布局属性（`labelCol` / `wrapperCol` / `layout` / `colon` ...），对应设计器里的「表单」节点属性
> - `schema`：formily ISchema —— `type: 'object'` + `properties`；每个字段用 `x-component` 声明组件（`Input` / `Input.TextArea` / `Select` / `NumberPicker` / `DatePicker` / `ArrayTable` ...）、`x-decorator` 声明装饰器（`FormItem`）、`title` 作为标签文案
>
> `formKey` / `name` / `description` 等表单元数据走 `PUT /api/form/:id` 单独维护，不混入 schema。后端将整个对象以 JSON 字符串存入 `FormItem.formSchema`，返回更新后的 `FormItem`（含最新 `updateTime`）。

- Endpoint : `PUT /api/form/:id/schema`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 表单主键 |

**Body**

| 字段     | 类型     | 必填 | 说明                                              |
| -------- | -------- | ---- | ------------------------------------------------- |
| `id`     | `String` | 是   | 表单主键（与 URL `:id` 一致，保存后写入 `schema.id`）|
| `form`   | `Object` | 否   | 表单布局属性（`labelCol` / `wrapperCol` / `layout` ...）|
| `schema` | `Object` | 是   | formily ISchema（`type: 'object'` + `properties`）|

> 示例
> ```http
> PUT {{host}}/api/form/1/schema
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "id": "1",
>   "form": { "labelCol": 6, "wrapperCol": 12, "layout": "vertical" },
>   "schema": {
>     "type": "object",
>     "properties": {
>       "applicant": {
>         "type": "string",
>         "title": "申请人",
>         "x-decorator": "FormItem",
>         "x-component": "Input",
>         "name": "applicant"
>       }
>     }
>   }
> }
> ```

- 响应

`data` 为更新后的 `FormItem` 对象（`formSchema` 字段已被覆盖）。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| null        | 表单不存在                 |
| null        | schema 必须为对象          |
| null        | schema.id 必须与 URL :id 一致 |

---

## 13. 流程运行时 (`/api/bpm-server/runtime`)

> 流程运行时域：员工「发起流程 → 我的待办 → 审批/退回」。本章与第 [11](#11-流程管理-bpmapiflow) 章（建模/部署）和第 [12](#12-表单管理-apiform) 章（表单元数据）相独立，本章只覆盖**已部署**流程的运行期接口。
>
> 本章接口挂在 `/bpm` 前缀下（网关按前缀路由到 BPM 服务），前端调用形如 `/api/bpm-server/runtime/...`。

### 公共资源

#### `StartableProcess`

> 「可发起的流程」列表项：流程主记录 + 已部署版本。

| 字段                   | 类型     | 必填 | 说明                                            |
| ---------------------- | -------- | ---- | ----------------------------------------------- |
| `id`                   | `Long`   | 是   | 流程定义主键（`FlowDefinition.id`）             |
| `flowKey`              | `String` | 是   | 流程编码                                        |
| `name`                 | `String` | 是   | 流程名称                                        |
| `category`             | `String` | 否   | 流程分类                                        |
| `description`          | `String` | 否   | 流程描述                                        |
| `deployedVersionId`    | `Long`   | 是   | 当前已部署版本（`status=1`）的 `FlowVersion.id` |
| `deployedVersionName`  | `String` | 是   | 已部署版本号（字符串，如 `"v2"`）               |

#### `StartProcessParams`

| 字段                | 类型                | 必填 | 说明                       |
| ------------------- | ------------------- | ---- | -------------------------- |
| `flowDefinitionId`  | `Long`              | 是   | 流程定义主键               |
| `flowVersionId`     | `Long`              | 是   | 已部署版本主键             |
| `formId`            | `Long` / `null`        | 否   | 启动表单 id；流程未挂启动表单时为 `null`                          |
| `variables`         | `Object<String,Any>` / `null` | 否   | 由表单 schema 渲染出的数据；流程未挂启动表单时传 `null`          |
| `attachmentIds`     | `Array<Long>`       | 否   | 「添加附件」上传的附件 id（13.16 返回的 `data.id`），发起时绑到实例，id 数组写进 `sys_flow_instance.start_attachment_ids`，条数累加到 `attachment_count` |
| `extAttachmentIds`  | `Array<Long>`       | 否   | 表单里 Upload 字段上传的附件 id（前端从 `variables` 里收集），**只绑到实例**（不写 `start_attachment_ids`、不进附件页，也不计入 `attachment_count`）。同一附件只能绑一次，重复提交已绑定的 id 会返回 `FILE-409` |
| `remark`            | `String`            | 否   | 发起备注（前端限 200 字）。以 `start_remark` 写进流程变量，节点 / 网关表达式可引用 `${start_remark}`；读发起节点变量时还原为 `remark` |

#### `ProcessInstance`

| 字段                | 类型     | 说明                                              |
| ------------------- | -------- | ------------------------------------------------- |
| `id`                | `String` | 流程实例 id（`PROC-1000` 风格）                   |
| `flowDefinitionId`  | `Long`   | 所属流程定义 id                                   |
| `flowVersionId`     | `Long`   | 启动时所基于的版本 id                             |
| `startBy`           | `Long`   | 发起人 id                                         |
| `startByName`       | `String` | 发起人用户名                                      |
| `startTime`         | `Date`   | 启动时间                                          |
| `status`            | `String` | `running` / `completed` / `rejected` / `cancelled` |
| `currentTaskName`   | `String` | 当前节点名（`running` 时存在）                    |

#### `ProcessInstanceItem`

> 流程查询页列表项（13.9）。比 `ProcessInstance` 多了 `flowKey` / `flowDefinitionName` 等展示字段，并且从该实例上还开着的任务聚合出 `currentAssigneeName` / `currentTaskName` 用于显示当前处理人 / 节点（并行、会签时多个任务用逗号拼接）；流程结束后 `currentAssignee*` 为空、`endTime` 有值。

| 字段                    | 类型     | 说明                                                                                       |
| ----------------------- | -------- | ------------------------------------------------------------------------------------------ |
| `id`                    | `String` | 流程实例 id（`PROC-1000` 风格）                                                            |
| `flowDefinitionId`      | `Long`   | 所属流程定义 id                                                                            |
| `flowVersionId`         | `Long`   | 启动时所基于的版本 id                                                                      |
| `flowKey`               | `String` | 流程编码                                                                                   |
| `flowDefinitionName`    | `String` | 流程名称                                                                                   |
| `startBy`               | `Long`   | 发起人 id                                                                                  |
| `startByName`           | `String` | 发起人用户名                                                                               |
| `startTime`             | `Date`   | 发起时间（创建时间）                                                                       |
| `status`                | `String` | `running` / `completed` / `rejected` / `cancelled`                                         |
| `currentAssignee`       | `Long`   | 保留字段；任务表只存登录名，当前实现不返回该字段，请用 `currentAssigneeName`              |
| `currentAssigneeName`   | `String` | 当前处理人用户名（仅 `running` 状态有值；多个用逗号拼接）                                  |
| `currentTaskName`       | `String` | 当前节点名称（仅 `running` 状态有值；多个用逗号拼接）                                      |
| `endTime`               | `Date`   | 流程结束时间（仅 `completed` / `rejected` 状态有值）                                       |

#### `TaskItem`

> 待办列表与详情共用同一结构，详情接口额外带回 `variables`。

| 字段                | 类型                | 说明                                              |
| ------------------- | ------------------- | ------------------------------------------------- |
| `id`                | `String`            | 任务 id（`TASK-2001` 风格）                       |
| `processInstanceId` | `String`            | 所属流程实例 id                                   |
| `flowDefinitionId`  | `Long`              | 流程定义 id                                       |
| `flowVersionId`     | `Long`              | 启动时所基于的版本 id（用于详情页「查看流程」渲染对应版本的 BPMN 图） |
| `flowDefinitionName`| `String`            | 流程名                                            |
| `flowKey`           | `String`            | 流程编码                                          |
| `taskName`          | `String`            | BPMN userTask 名                                  |
| `taskKey`           | `String`            | BPMN userTask id；多个当前任务时用逗号拼起来        |
| `taskAssignee`      | `String`            | 当前各任务的处理人；多个当前任务时用逗号拼起来       |
| `startBy`           | `Long`              | 流程发起人 id                                     |
| `startByName`       | `String`            | 流程发起人用户名                                  |
| `assignee`          | `String`            | 当前处理人用户名（`sys_user.username`）          |
| `assigneeName`      | `String`            | 当前处理人用户名                                  |
| `sameAsStarter`     | `Int`               | 处理人是否就是发起人：`1` 是 / `0` 否。`auto_pass` 策略下这类任务会被立即自动通过；`mark` / `forbid` 下前端据此提示「本人自审」；`ignore` 时恒为 `0` |
| `createTime`        | `Date`              | 到达时间                                          |
| `variables`         | `Object<String,Any>`| 流程变量快照（仅详情接口返回）                   |
| `formSchema`        | `String`            | 当前审批节点表单 schema 的 JSON 字符串（仅详情接口返回，审批页用它渲染可编辑的节点表单） |
| `operations`        | `Array<Operation>`  | 当前任务可执行操作（仅详情接口返回）。后端按 userTask 节点的 `flowable.operations` 字段（code 集合）展开为按钮定义：编码在节点上有 `flowable:operation` 定义的用节点上的定义，缺失的按系统目录解析；审批页按此列表渲染右上角按钮，点击时把 `code` 作为 `action` 传给 13.6 |
| `nodeHistories`     | `Array<NodeHistoryItem>` | 历史节点信息（仅详情接口返回），详情页「申请内容」按数组逐个渲染只读 ProForm |

#### `NodeHistoryItem`

> 历史节点信息：详情接口 `nodeHistories` 数组的元素。详情页「申请内容」按数组逐个渲染只读 ProForm。

| 字段              | 类型                     | 说明                                                            |
| ----------------- | ------------------------ | --------------------------------------------------------------- |
| `taskKey`         | `String`                 | BPMN userTask id；启动节点固定为 `__start__`                    |
| `taskName`        | `String`                 | 节点展示名（如「部门经理审批」「启动」），详情页用作小节标题     |
| `formSchema`      | `String`                 | 该节点的 formSchema JSON 字符串（formily 结构 `{ form, schema }`，用于渲染只读表单）         |
| `variables`       | `Object<String, Object>` | 该节点提交时的变量快照（按字段名取字段值）                      |
| `completedAt`     | `Date`                   | 该节点提交时间（ISO，可选）                                     |
| `completedBy`     | `String`                 | 该节点处理人用户名（启动节点为流程发起人，可选）              |
| `completedByName` | `String`                 | 该节点处理人用户名（可选）                                      |

#### `ApprovalParams`

| 字段           | 类型                     | 必填 | 说明                                                                            |
| -------------- | ------------------------ | ---- | ------------------------------------------------------------------------------- |
| `action`       | `String`                 | 是   | 动态操作编码，13.8 接口 `task.operations[i].code`（如 `pass` / `reject` / `return`）|
| `comment`      | `String`                 | 否   | 审批意见                                                                        |
| `variables`    | `Object<String, Object>` | 否   | 当前审批节点表单提交时的字段值（key=字段名，value=该字段当前的值）。无节点表单时可不传 |
| `attachmentIds` | `Array<Long>`           | 否   | 本次审批随附的附件 id 列表（13.16 上传接口返回的 `data.id`）。写进 `biz_task.attachment_ids`，条数累加到 `sys_flow_instance.attachment_count` |
| `extAttachmentIds` | `Array<Long>`        | 否   | 节点表单里 Upload 字段上传的附件 id（前端从 `variables` 里收集），**只绑到当前任务**（不写 `biz_task.attachment_ids`、不进附件页，也不计入 `attachment_count`）。同一附件只能绑一次，重复提交已绑定的 id 会返回 `FILE-409` |

#### `ApprovalResult`

| 字段                | 类型                     | 说明                                                          |
| ------------------- | ------------------------ | ------------------------------------------------------------- |
| `taskId`            | `String`                 | 处理的任务 id                                                 |
| `processInstanceId` | `String`                 | 所属流程实例 id                                               |
| `action`            | `String`                 | 实际执行的动作（与请求一致）                                  |
| `finished`          | `Boolean`                | 通过后流程是否跑完                                            |
| `nextTaskKey`       | `String`                 | 通过且未跑完时，下一节点的 userTask key                       |
| `variables`         | `Object<String, Object>` | 请求中 `variables` 的原样回传（无节点表单时为 null）          |

#### `ProcessInstanceStatus`

> 流程实例当前状态（13.11）。「我的任务」页点「查看」时用：`flowVersionId` 用来拉 BPMN XML 渲染流程图（11.10），`currentTasks[].taskKey` 用来在图上标出当前所在节点，`completedNodeIds` 用来标出已经走过的节点。

| 字段                | 类型                        | 说明                                                    |
| ------------------- | --------------------------- | ------------------------------------------------------- |
| `processInstanceId` | `String`                    | 流程实例 id                                             |
| `flowDefinitionId`  | `Long`                      | 所属流程定义 id                                        |
| `flowVersionId`     | `Long`                      | 渲染流程图用的版本 id（调 11.10 拉该版本的 BPMN XML）    |
| `status`            | `String`                    | `running` / `completed` / `rejected` / `cancelled`      |
| `currentTasks`      | `Array<InstanceTaskState>`  | 当前待办节点；并行网关时可能多个，流程已结束时为空数组   |
| `completedNodeIds`  | `Array<String>`             | 已经走过的节点 id（BPMN element id，含开始事件；被自动跳过的节点也算走过）         |

#### `InstanceTaskState`

> 实例当前待办节点。

| 字段           | 类型     | 说明                                            |
| -------------- | -------- | ----------------------------------------------- |
| `taskKey`      | `String` | BPMN userTask id（用于在流程图上标出该节点）   |
| `taskName`     | `String` | BPMN userTask name                             |
| `assignee`     | `String` | 处理人用户名；待认领（无人认领）时为空         |
| `assigneeName` | `String` | 处理人用户名                                    |

#### `ClaimResult`

> 签收（认领）任务的结果（13.10）。

| 字段                | 类型     | 说明                 |
| ------------------- | -------- | -------------------- |
| `taskId`            | `String` | 被签收的任务 id      |
| `processInstanceId` | `String` | 所属流程实例 id      |
| `assignee`          | `String` | 签收后的处理人用户名 |
| `assigneeName`      | `String` | 签收后的处理人用户名 |

#### `Operation`

> 操作定义元数据。出现在两处：
> - **设计器目录（13.7）**：后端列出全部支持的 Operation（如 `pass` / `reject` / `return`），作为设计器「审核操作」区域里可挑选的现成按钮
> - **运行时任务载荷（13.8）**：`task.operations` 是 userTask 节点 `flowable.operations` 字段展开后的子集（节点上 `flowable:operation` 给出的自定义按钮定义优先于系统目录），按此列表渲染审批页右上角按钮，点击时把 `code` 作为 `action` 传给 13.6 审批任务

| 字段         | 类型                                                                                  | 必填 | 说明                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`       | `String`                                                                              | 是   | 唯一编码（如 `pass` / `reject` / `return`）。提交时作为 `action` 传回 13.6 审批任务                                                                |
| `name`       | `String`                                                                              | 是   | 显示名（如「通过」「拒绝」「退回」）                                                                                                              |
| `buttonType` | `String`                                                                              | 否   | 按钮样式，取值 `primary` / `default` / `danger` / `dashed` / `link`；不传时前端按 `code` 兜底：`pass→primary`、`reject→danger`、其余 `default` |
| `icon`       | `String`                                                                              | 否   | antd 图标名（Outlined 系列，如 `CheckCircleOutlined`），前端按字符串映射到具体组件；不传或映射失败时不显示图标                                  |
| `builtin`    | `Boolean`                                                                             | 否   | `true` = 后端按任务状态自动附加（有可退节点时的驳回、转办、代办，以及代办中的「办理完成（交回）」）；设计器目录与设计时配置的按钮为 `false`。审批页据此分两组展示，中间加分隔线 |

### 13.1 列出可发起的流程

> 「发起流程」页的主读取接口：只列出当前最新「已部署」版本对应的流程。

- Endpoint : `GET /api/bpm-server/runtime/process/startable`

- 请求

**Query 参数**

| 字段       | 类型     | 必填 | 说明             |
| ---------- | -------- | ---- | ---------------- |
| `page`     | `Int`    | 否   | 页码，默认 `1`   |
| `size`     | `Int`    | 否   | 每页条数，默认 `10` |
| `flowKey`  | `String` | 否   | 流程编码（模糊） |
| `name`     | `String` | 否   | 流程名称（模糊） |
| `category` | `String` | 否   | 分类（精确）     |

> 示例
> ```http
> ### 列出可发起的流程
> @host = http://auth.tjava.com
>
> GET {{host}}/api/bpm-server/runtime/process/startable?page=1&size=10&category=人事
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": 1,
        "flowKey": "leave",
        "name": "请假审批",
        "category": "人事",
        "description": "员工请假审批流程",
        "deployedVersionId": 2,
        "deployedVersionName": "v2"
      }
    ],
    "page": 1,
    "size": 10,
    "total": 1
  }
}
```

### 13.2 查询流程启动表单

> 「发起流程」页跳转到 `/admin/start/process?flowKey=xxx` 时调此接口拉启动表单（含 `formSchema` JSON）。
> 启动表单取**已部署版本配置的初始表单**（`FlowVersion.initialFormId`，见 11.16）。

- Endpoint : `GET /api/bpm-server/runtime/process/:flowKey/start-form`

- 请求

**路径参数**

| 字段      | 类型     | 必填 | 说明     |
| --------- | -------- | ---- | -------- |
| `flowKey` | `String` | 是   | 流程编码 |

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/process/leave/start-form
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段                | 类型     | 必填 | 说明                                |
| ------------------- | -------- | ---- | ----------------------------------- |
| `success`           | `Boolean`| 是   | 是否成功                            |
| `data`              | `Object` | 否   | 启动表单                            |
| `data.flowDefinitionId` | `Long` | 是   | 流程定义 id（= `StartableProcess.id`） |
| `data.flowVersionId`    | `Long` | 是   | 已部署版本 id                       |
| `data.formId`           | `Long` | 是   | 启动表单 id                         |
| `data.formName`         | `String`| 是   | 启动表单名                          |
| `data.flowName`         | `String`| 是   | 流程名称（冗余，便于填单页展示）    |
| `data.category`         | `String`| 否   | 流程分类（冗余，便于填单页展示）    |
| `data.versionName`      | `String`| 是   | 已部署版本名称（如 `v2`，冗余）     |
| `data.formSchema`       | `String`| 是   | 表单设计器产出的 schema JSON 字符串 |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "flowDefinitionId": 1,
>     "flowVersionId": 2,
>     "formId": 1,
>     "formName": "请假申请单",
>     "flowName": "请假审批",
>     "category": "人事",
>     "versionName": "v2",
>     "formSchema": "{\"id\":\"1\",\"key\":\"leave_request\", ...}"
>   }
> }
> ```

- 失败

| `errorCode`    | `errorMessage`                |
| -------------- | ----------------------------- |
| RUNTIME-404    | 流程不存在或未部署            |

### 13.3 启动流程实例

> 用户在「发起流程」填单页提交后调用此接口；申请人从当前登录会话由后端取得，前端不传。成功后返回新创建的 `ProcessInstance`，前端可跳到「我的任务」页跟进。

- Endpoint : `POST /api/bpm-server/runtime/process/start`

- 请求

`Content-Type: application/json`

| 字段               | 类型              | 必填 | 说明                                                                                  |
| ------------------ | ----------------- | ---- | ------------------------------------------------------------------------------------- |
| `flowDefinitionId` | `Long`            | 是   | 流程定义 id                                                                           |
| `flowVersionId`    | `Long`            | 是   | 版本 id                                                                               |
| `formId`           | `Long` / `null`   | 否   | 启动表单 id；流程未挂启动表单时为 `null`                                              |
| `variables`        | `Object` / `null` | 否   | 启动变量（键值对）；流程未挂启动表单时传 `null`，避免提交 ProForm 隐藏字段等冗余内容 |
| `attachmentIds`    | `Array<Long>`     | 否   | 发起页「添加附件」上传的附件 id（13.16 返回的 `data.id`），绑到实例上                 |
| `extAttachmentIds` | `Array<Long>`     | 否   | 表单里 Upload 字段上传的附件 id（从 `variables` 里收集），**只绑到实例**、不写 `start_attachment_ids`，也不计入 `attachment_count`。同一附件只能绑一次，重复提交已绑定的 id 会返回 `FILE-409` |

> 示例
> ```http
> POST {{host}}/api/bpm-server/runtime/process/start
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "flowDefinitionId": 1,
>   "flowVersionId": 2,
>   "formId": 1,
>   "variables": { "applicant": "张三", "days": 1, "reason": "家中有事" },
>   "attachmentIds": [12],
>   "extAttachmentIds": [15, 16],
>   "remark": "情况紧急，请尽快处理"
> }
> ```

- 响应

`data` 为新建的 `ProcessInstance` 对象（含后端返回的 `startBy` / `startByName`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": "PROC-1000",
>     "flowDefinitionId": 1,
>     "flowVersionId": 2,
>     "startBy": 1,
>     "startByName": "admin",
>     "startTime": "2026-08-15T10:00:00+08:00",
>     "status": "running",
>     "currentTaskName": "部门经理审批"
>   }
> }
> ```

- 失败

| `errorCode`    | `errorMessage`     |
| -------------- | ------------------ |
| RUNTIME-400    | 缺少必要参数       |

### 13.4 列出我的待办任务

> 「我的任务」页的主读取接口：后端从当前登录会话取用户身份，前端只传查询范围 `type`。`type` 决定是查「待我处理」/「我发起的」/「待认领」三类任务。
>
> `type=unassigned`（待认领）走的是**候选池**匹配：任务上没有固定处理人，而是按节点上配置的候选来源命中当前用户。
> 候选来源有两个维度，可组合：
>
> - **候选类型**：候选用户 / 候选职务 / **候选职级**（`biz_task_candidate.candidate_type` = `1` / `3` / `4`）；
>   候选角色**已下线**（设计器不再提供，后端也不再解析）：老流程上的角色候选入库为 `0`（未知），
>   任务照常进候选池、能被认领，只是不参与自动指派；
> - **组织范围**：公司 / 子公司 / **顶级部门** / **当前部门**（`candidate_org_type` = `company` / `subsidiary` / `topDept` / `dept`）。
>   `topDept` 指发起人**向上回溯到最顶层的部门类机构**（含整棵子树），发起时快照到实例上；
>   `dept` 指发起人自己的部门。
>
> 候选行上的 `candidate_code` 已经把组织维度拼进了编码，格式 **`组织id:标识`** ——
> 候选职务 / 候选职级分别是 `38:7` / `38:3`（角色 `38:5` 仅历史流程）；
> 候选用户例外，仍是裸登录名。**标识一律是 id**（职务 id / 职级值），不是编码：
> `pos_code` 是业务可改的字段，改了名字历史候选池就对不上。
>
> 认领时后端把 JWT 里的职务、职级、角色**标识**各**展开成三份**，直接按值 `IN` 查询，
> 组织范围不再单独比对。以职务 `38:3:7`（岗位部门:职级:职务id）为例：
>
> | 展开值 | 含义                                                  |
> | ------ | ----------------------------------------------------- |
> | `38:7` | 当前部门 —— 岗位所属部门                               |
> | `37:7` | 顶级部门 —— 该部门向上到最顶层的部门类机构             |
> | `36:7` | 公司或子公司 —— 该部门再向上第一个公司 / 子公司        |
>
> 同一岗位的职级展开成 `38:3` / `37:3` / `36:3`，角色展开成 `38:5` / `37:5` / `36:5`。
> 直接授予的角色不带岗位部门前缀，按用户自己的部门展开成这三份。
>
> **节点上配的候选值也必须是 id**：设计器「候选职务 / 候选职级」写进 `flowable:candidateGroups`
> 的是职务 id / 职级值。本次改动上线后，**老流程（写的是编码）要重新选一遍候选并重新发布**，
> 否则匹配不上 —— 这种情况后端会打 warn（`候选值不是 id，按无效处理`）。
>
> 任务创建时还会自动「落人」（`BizTaskEventListener` → `CandidateAssigneeResolver`）：
>
> | 候选池解析结果 | 行为                                                                                          |
> | -------------- | --------------------------------------------------------------------------------------------- |
> | 0 个处理人     | 自动跳过该节点：`taskStatus` = `6`（跳过）、`approveResult` = `skip`、备注「无匹配处理人，自动跳过」，轨迹上留一条记录 |
> | 1 个处理人     | 直接设为 `assignee`，不用等人认领                                                             |
> | 多个处理人     | 留在候选池，等人认领（原有行为）                                                              |
>
> 跳过只在**节点本来配了候选**时发生；完全没有候选配置的节点按配置错误处理（只记 error、不跳过），
> 候选解析接口不可用时同样不跳过，任务留在待认领。
>
> 「落人」的解析口径（`POST /internal/user/candidates`）：候选职务 = **组织范围内挂该职务的岗位
> → 岗位上的在岗人员**；候选职级先按等级找到职务（同等级可能有多个），再逐个套同一套逻辑。
>
> 组织范围**直接查 `post` 表上的冗余列**，不沿部门树上溯（列由 `PostRedundantRefresher` 维护，
> 岗位改部门、部门改上级 / 机构类型时重算）：
>
> | `candidateGroupOrgType` | 匹配条件                | 含义                                  |
> | ----------------------- | ----------------------- | ------------------------------------- |
> | `dept`                  | `post.dept_id = orgId`  | 当前部门，只看本部门                  |
> | `topDept`               | `post.top_dept_id = orgId` | 顶级部门，含整棵部门子树           |
> | `company`               | `post.company_id = orgId`  | 公司，含下属子公司及其部门         |
> | `subsidiary`            | `post.subsidiary_id = orgId` | 子公司，含下级部门               |
>
> 老流程节点没写 `orgType` 时退化成「`dept` 及其子树」，与加冗余列之前一致。
> 公司口径仍比待认领列表的「部门 / 顶级部门 / 公司三份展开值精确匹配」略宽（公司下嵌套子公司的部门也算），
> 自动指派只会更少跳过，不会漏人。
>
> **冗余列的口径**：`company_id` / `subsidiary_id` 取岗位部门**最近**的公司 / 子公司祖先，
> `top_dept_id` 取整条链上**最高一级**「部门」节点（部门直接挂在公司 / 子公司上时为 `NULL`）。
>
> **顶级部门与公司 / 子公司是按「岗位所属部门」查当前商户的部门树得到的**，不是取登录 token 上本人的组织值
> —— 一个人可能有多个岗位，岗位的部门不一定等于本人部门。取不到（纯编码、部门已删、部门树服务不可用）时
> 才退化成用本人部门 / 本人顶级部门 / 本人公司。
>
> **处理人就是发起人**的任务会在 `sameAsStarter` 上标出来（`1` 是 / `0` 否）。怎么处理由后端配置
> `bpm.approval.same-assignee-policy` 决定，默认自动通过并留痕 —— 见 [13.6](#136-审批任务)。
> 这条规则只覆盖**固定处理人**（指定人 / 候选人 / 直接主管，任务的 `assignee` 有值）；
> 候选池（候选职务 / 候选职级 / 候选角色）在认领前不知道是谁，不参与判定。
> 策略为 `ignore` 时不写这个标记（完全维持旧行为）。


- Endpoint : `GET /api/bpm-server/runtime/tasks`

- 请求

**Query 参数**

| 字段   | 类型     | 必填 | 说明                                                                            |
| ------ | -------- | ---- | ------------------------------------------------------------------------------- |
| `type` | `String` | 是   | 查询类型：`todo` 待我处理 / `started` 我发起的 / `unassigned` 待认领            |
| `page` | `Int`    | 否   | 页码，默认 `1`                                                                  |
| `size` | `Int`    | 否   | 每页条数，默认 `10`                                                             |

> **`type=started` 的口径**：一行 = 一个**还有任务在跑**的实例（并行 / 会签的多个当前任务合成一行，
> `taskName` 用逗号拼起来）。已经走完的实例不进这个列表，`total` 也只算这类实例 ——
> 过滤条件在 SQL 里（`exists` 于 `biz_task`），不是在内存里丢掉，所以每页返回的行数恒等于 `size`
> （最后一页除外），不会出现「一页 10 条却只有 6 行」。

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/tasks?type=todo&page=1&size=10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": "TASK-2001",
        "processInstanceId": "PROC-900",
        "flowDefinitionId": 1,
        "flowDefinitionName": "请假审批",
        "flowKey": "leave",
        "taskName": "部门经理审批",
        "taskKey": "Task_approve",
        "startBy": 1,
        "startByName": "admin",
        "assignee": "admin",
        "assigneeName": "admin",
        "sameAsStarter": 0,
        "createTime": "2026-08-15T09:00:00+08:00"
      }
    ],
    "page": 1,
    "size": 10,
    "total": 1
  }
}
```

### 13.5 查询任务详情

> 「我的任务」页点击「处理」跳转独立详情页 `/admin/tasks/detail?taskId=xxx` 时调用。回执额外带回 `variables`（即启动流程时提交的变量快照）、`formSchema`（当前审批节点对应的表单 schema JSON 字符串，详情页用它渲染可编辑的节点表单）、`operations`（当前任务可执行操作 `Operation[]`，后端按 userTask 节点的 `flowable.operations` 字段展开，节点上的 `flowable:operation` 自定义按钮定义优先于系统目录，详情页右上角按此渲染按钮；如为空数组则该任务不允许审批操作）以及 `nodeHistories`（历史节点数组，每条包含该节点的 `formSchema` 与该节点提交时的 `variables` 快照，详情页「申请内容」卡片按节点逐个渲染只读 ProForm）。

- Endpoint : `GET /api/bpm-server/runtime/tasks/:id`

- 请求

**路径参数**

| 字段 | 类型     | 必填 | 说明     |
| ---- | -------- | ---- | -------- |
| `id` | `String` | 是   | 任务 id  |

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/tasks/TASK-2001
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `TaskItem` 对象（含 `variables`、`formSchema` 与 `nodeHistories`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": "TASK-2001",
>     "processInstanceId": "PROC-900",
>     "flowDefinitionId": 1,
>     "flowDefinitionName": "请假审批",
>     "flowKey": "leave",
>     "taskName": "部门经理审批",
>     "taskKey": "Task_approve",
>     "startBy": 1,
>     "startByName": "admin",
>     "assignee": "admin",
>     "assigneeName": "admin",
>     "createTime": "2026-08-15T09:00:00+08:00",
>     "variables": { "applicant": "张三", "days": 1, "reason": "家中有事" },
>     "formSchema": "{\"id\":\"1\",\"key\":\"leave_request\",\"name\":\"请假申请单\",\"fields\":[{\"id\":\"f_applicant\",\"valueType\":\"text\",\"label\":\"申请人\",\"name\":\"applicant\",\"required\":true},{\"id\":\"f_days\",\"valueType\":\"digit\",\"label\":\"请假天数\",\"name\":\"days\",\"required\":true},{\"id\":\"f_reason\",\"valueType\":\"textarea\",\"label\":\"请假事由\",\"name\":\"reason\",\"required\":true,\"rows\":3}]}",
>     "operations": [
>       { "code": "pass",   "name": "通过", "buttonType": "primary", "icon": "CheckCircleOutlined" },
>       { "code": "reject", "name": "拒绝", "buttonType": "danger",  "icon": "CloseCircleOutlined" }
>     ],
>     "nodeHistories": [
>       {
>         "taskKey": "__start__",
>         "taskName": "启动",
>         "formSchema": "{\"id\":\"1\",\"key\":\"leave_request\",\"name\":\"请假申请单\",\"fields\":[{\"id\":\"f_applicant\",\"valueType\":\"text\",\"label\":\"申请人\",\"name\":\"applicant\",\"required\":true},{\"id\":\"f_days\",\"valueType\":\"digit\",\"label\":\"请假天数\",\"name\":\"days\",\"required\":true},{\"id\":\"f_reason\",\"valueType\":\"textarea\",\"label\":\"请假事由\",\"name\":\"reason\",\"required\":true,\"rows\":3}]}",
>         "variables": { "applicant": "张三", "days": 1, "reason": "家中有事" },
>         "completedAt": "2026-08-15T08:30:00+08:00",
>         "completedBy": "admin",
>         "completedByName": "admin"
>       }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| TASK-404    | 任务不存在     |

### 13.6 审批任务

> 在流程实例处理页 `/admin/process/instance` 中点击审批按钮时调用。`action` 取值由 13.12 接口 `currentTask[].operations[i].code` 决定，可携带 `variables`（当前审批节点表单的最新字段值，覆盖发起人提交时的同名变量）。
>
> | `action`   | 语义 | 引擎实现 | 流程走向 |
> | ---------- | ---- | -------- | -------- |
> | `pass`     | 通过 | `complete`（代办中则 `resolveTask`，任务交回原处理人） | 按 BPMN 流转到下一节点；没有下一节点则整单结束 |
> | `reject`   | 拒绝 | `deleteProcessInstance` | 直接结束，实例 `result=reject`，不再生成任务 |
> | `return`   | 驳回 | `changeActivityState` 跳转 | 退回 `targetTaskKey`（缺省为上一个已完成节点），该节点重新生成待办 |
> | `transfer` | 转办 | `setAssignee` | 任务换人，流程不动；原处理人不再持有该任务 |
> | `delegate` | 代办 | `delegateTask` | 被委派人处理，办完（`resolveTask`）回到原处理人确认 |
>
> 转办 / 代办不改流程走向，**所有运行中的任务默认都带这两个按钮**（不必节点上配置，配了也不重复）；
> 代办中的任务只返回一个「办理完成（交回）」，转办 / 驳回 / 拒绝留给原处理人。
>
> 驳回也会自动补，但**只在确实退得回去时**补：首个审批节点（上一环只有开始事件）没有历史节点，
> 不下发这个按钮，点开空列表没有意义。判定口径与 13.19 一致。
>
> 驳回 / 转办 / 代办 / 拒绝 / 撤销都会在 `biz_task_log` 留一条流转记录（13.13 的 `logs`）。

- Endpoint : `POST /api/bpm-server/runtime/tasks/:id/approval`

- 请求

**路径参数**

| 字段 | 类型     | 必填 | 说明     |
| ---- | -------- | ---- | -------- |
| `id` | `String` | 是   | 任务 id  |

**Body**（`Content-Type: application/json`）

| 字段           | 类型                     | 必填 | 说明                                                                            |
| -------------- | ------------------------ | ---- | ------------------------------------------------------------------------------- |
| `action`       | `String`                 | 是   | 动态操作编码：`pass` / `reject` / `return` / `transfer` / `delegate`            |
| `comment`      | `String`                 | 否   | 审批意见；`return` / `reject` 必填                                              |
| `targetTaskKey`| `String`                 | 否   | 驳回目标节点（userTask 的 taskDefKey）；`return` 时用，不传退回上一个已完成节点 |
| `targetAssignee`| `String`                | 否   | 转办 / 代办的目标用户登录名；`transfer` / `delegate` 必填，不能是自己          |
| `variables`    | `Object<String, Object>` | 否   | 当前审批节点表单提交时的字段值（key=字段名，value=该字段当前的值）。无节点表单时可不传 |
| `attachmentIds` | `Array<Long>`           | 否   | 本次审批随附的附件 id 列表（来自 13.16 上传接口的 `data.id`）。与意见同事务提交，绑定失败整单回滚 |
| `extAttachmentIds` | `Array<Long>`        | 否   | 节点表单里 Upload 字段上传的附件 id（前端从 `variables` 里收集），**只绑到当前任务**、不写 `biz_task.attachment_ids`，也不计入 `attachment_count`。同一附件只能绑一次，重复提交已绑定的 id 会返回 `FILE-409` |

> 示例
> ```http
> POST {{host}}/api/bpm-server/runtime/tasks/TASK-2001/approval
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "action": "pass",
>   "comment": "同意，注意补充材料",
>   "attachmentIds": [12],
>   "variables": {
>     "applicant": "张三",
>     "days": 1,
>     "reason": "家中有事"
>   }
> }
> ```

- 响应

`data` 为 `ApprovalResult` 对象（包含原样回传的 `variables`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "taskId": "TASK-2001",
>     "processInstanceId": "PROC-900",
>     "action": "pass",
>     "finished": false,
>     "nextTaskKey": "Task_approve",
>     "variables": {
>       "applicant": "张三",
>       "days": 1,
>       "reason": "家中有事"
>     }
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| TASK-404    | 任务不存在 / 任务已结束或不存在 |
| TASK-403    | 不能审批自己发起的任务，请转交他人处理（`same-assignee-policy=forbid` 时，只拦 `pass` / `reject`） |
| TASK-410    | 驳回失败：当前节点不支持退回到该节点 |
| TASK-411    | 没有可驳回的历史节点 / 不能驳回当前节点 |
| TASK-413    | 代办中的任务只能办理完成后交回原处理人 |
| TASK-414    | 请选择转办 / 代办的处理人 / 不能转办 / 代办给自己 / 处理人不存在 |

> **申请人与处理人是同一人**时，按后端配置 `bpm.approval.same-assignee-policy` 处理
> （只对固定处理人生效，候选池不参与）：
>
> | 配置值              | 行为                                                                                         |
> | ------------------- | -------------------------------------------------------------------------------------------- |
> | `auto_pass`（默认） | 任务一生成就自动按 `pass` 完成：`approveResult` = `pass`、`remark` = 「发起人自审，自动通过」，轨迹上留一条处理记录。同一人连着占多个节点会一路跳下去，上限 `same-assignee-max-skip`（默认 20 个任务），防止流程画成环 |
> | `mark`              | 照常由本人审批，任务上 `sameAsStarter = 1`，前端显示「本人自审」                              |
> | `forbid`            | 本人调用本接口直接返回 `TASK-403`，只能由他人处理                                              |
> | `ignore`            | 整套机制关掉：不跳过、不拦截，也不写 `sameAsStarter` 标记                                 |
>
> 自动通过由**任务创建事件**触发（后端 `BizTaskEventListener` → `SameAssigneeHandler`），
> 不在 `startProcess` / `approve` 里单独调用：发起、审批、退回进去的节点走同一条路径。
> 发起人取 `sys_flow_instance.start_by_name`，已跳过的节点数取 `biz_task`，
> 不回查 Flowable 的运行时 / 历史表；`forbid` 的自审判定同样只读业务表。
>
> 自动通过不会写节点表单变量 —— BPMN 里依赖 `Activity_xxx_` 变量的网关会走默认分支。

### 13.7 查询支持的操作目录

> **设计器专用**：流程设计器 `/admin/flows/designer`（X6 版）与 `/admin/flows/bpmn-designer`（BPMN 版）选中 userTask 节点后，右侧面板「审核操作」区域的可选项来自此接口。后端返回系统**全部**支持的 `Operation` 列表（如 `pass` / `reject` / `return`）。
>
> BPMN 版设计器的审核按钮**只有自定义一种**：可在设计器里自由增删按钮（也可以挑系统目录里现成的），节点上写 `flowable:operations="pass,cc"`，并在 `<extensionElements>` 里给出每个按钮的定义：
>
> ```xml
> <bpmn:userTask id="Activity_1aiwzsw" name="主管审批" flowable:operations="pass,cc">
>   <bpmn:extensionElements>
>     <flowable:operation name="通过" code="pass" buttonType="primary" icon="CheckCircleOutlined" />
>     <flowable:operation name="抄送" code="cc" buttonType="default" icon="MailOutlined" />
>   </bpmn:extensionElements>
> </bpmn:userTask>
> ```
>
> `flowable:operations` 是按钮编码集合（顺序即展示顺序），`flowable:operation` 是按钮定义（`code` 编码、`name` 显示名、`buttonType` 样式、`icon` 图标名，均为可选属性）。
>
> **没有指定就没有操作按钮**：新建的 userTask、从旧版本导入的节点、导入的 BPMN 文件，只要设计器里没配按钮，节点上就不写 `flowable:operations` / `<flowable:operation>`（设计器不再自动补「通过 / 拒绝」）。运行时该节点显示哪些按钮由后端决定，与设计器是否写入这两个属性无关。已有按钮定义的节点原样保留，不会被覆盖。
>
> **审核结果变量**（`flowable:resultVariable`）已从设计器面板移除：审批动作本身已经记在任务记录 `biz_task.approve_result` 上，不需要再往流程变量里写一份。老流程 XML 里如果还留着这个属性，解析 / 重新保存时原样保留（不会被清掉），设计器不再读写它。
>
> 节点上还可以配 **会签**：审批方式选「会签」时，节点下写标准的 **多实例标签** `bpmn:multiInstanceLoopCharacteristics`（Flowable 用 `flowable:collection` / `flowable:elementVariable` 两个扩展属性承载参与人与实例变量）；选「常规审批」时不写这个标签（标签不存在即常规审批）：
>
> ```xml
> <!-- 候选用户会签：每个实例对应一个办理人 -->
> <bpmn:userTask id="Activity_1aiwzsw" name="主管审批"
>   flowable:operations="pass,reject"
>   flowable:assignee="${approver}">
>   <bpmn:multiInstanceLoopCharacteristics
>     isSequential="false"
>     flowable:collection="${flowUtils.strToList('kermit,abel')}"
>     flowable:elementVariable="approver">
>     <bpmn:completionCondition>${nrOfCompletedInstances/nrOfInstances >= 0.5}</bpmn:completionCondition>
>   </bpmn:multiInstanceLoopCharacteristics>
> </bpmn:userTask>
>
> <!-- 候选职务 / 候选职级 / 候选角色会签：每个实例对应一个候选组 -->
> <bpmn:userTask id="Activity_1aiwzsw" name="主管审批"
>   flowable:operations="pass,reject"
>   flowable:candidateGroups="${approver}">
>   <bpmn:multiInstanceLoopCharacteristics
>     isSequential="false"
>     flowable:collection="${flowUtils.strToList('3')}"
>     flowable:elementVariable="approver">
>     <bpmn:completionCondition>${nrOfCompletedInstances/nrOfInstances >= 0.5}</bpmn:completionCondition>
>   </bpmn:multiInstanceLoopCharacteristics>
> </bpmn:userTask>
> ```
>
> - `isSequential`：`false` = 并行会签、`true` = 串行会签（`false` 是 BPMN 的默认值，设计器并行会签时这个属性可以不写）；
> - `flowable:collection`：参与人集合表达式，设计器固定写成 `${flowUtils.strToList('编码1,编码2')}`，编码来自节点上配置的审核人（候选用户 / 候选职务 / 候选职级 / 候选角色）；
> - `flowable:elementVariable`：每个实例的处理人变量名，设计器固定用 `approver`；
> - 节点上的处理人指向这个变量：**候选用户**会签写 `flowable:assignee="${approver}"`（每个实例的处理人就是这个变量的值）；**候选职务 / 候选职级 / 候选角色**会签写 `flowable:candidateGroups="${approver}"`（每个实例对应一个候选组，职务 / 职级 / 角色的区别仍由 `<extensionElements>` 里的 `flowable:candidateGroupType` 区分）；
> - `bpmn:completionCondition`：完成条件表达式，由设计器的「通过比例」换算，统一按 `${nrOfCompletedInstances/nrOfInstances >= 比例}` 生成（如 `50%` → `${nrOfCompletedInstances/nrOfInstances >= 0.5}`，`100%` → `${nrOfCompletedInstances/nrOfInstances >= 1}`）。注意后端求比值时要用浮点：两个整型相除在 JUEL 里是整除，`2/4` 会算成 `0` 而不是 `0.5`。
>
> 会签模式下参与人只写在集合表达式里，节点上不再写 `flowable:candidateUsers`（候选职务 / 候选职级 / 候选角色的来源类型仍由 `<extensionElements>` 里的 `flowable:candidateGroupType` 区分）。后端按集合表达式解析出参与人、给每个参与人创建一个会签任务并按完成条件统计通过比例：达到「通过比例」该节点通过；未达到且所有人都已审批的按未通过处理（是否「一人否决」由后端定）。
>
> **候选来源的两个扩展属性**（写在 userTask 的 `<extensionElements>` 里）：
>
> | 属性                             | 取值                                                              | 说明                                                       |
> | -------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- |
> | `flowable:candidateGroupType`    | `position` 候选职务 / `level` 候选职级                            | 决定 `candidate_type`：`3` / `4`（候选用户 `candidateUsers` 为 `1`）；其余取值（历史 `role` 候选角色）按 `0` 入库，进池子但不参与自动指派 |
> | `flowable:candidateGroupOrgType` | `company` / `subsidiary` / `topDept` / `dept`                     | 「发起人所在」的组织范围；`topDept` = 发起人向上回溯到最顶层的部门类机构（含子树），`dept` = 发起人自己的部门；不写按 `company` 处理 |
>
> 组织范围不单独存一列参与匹配 —— 发起时把组织 id 直接拼进 `biz_task_candidate.candidate_code`
> （`组织id:标识`，如 `37:7`，标识是职务 id / 职级值），认领时按用户自己的当前部门 /
> 顶级部门 / 公司各拼一份直接 `IN` 匹配，详见 [13.4](#134-列出我的待办任务)。
>
> 当前**实例运行时**当前任务可执行的操作不是此接口返回的，而是由 13.8 接口 `task.operations` 给出：后端按 userTask 节点的 `flowable.operations` 展开按钮定义 —— 编码在节点上有 `flowable:operation` 定义的用节点上的定义，缺失的再按系统目录解析；节点没配 `flowable.operations` 时该任务没有可执行操作。
>
> **关联表单**：BPMN 版设计器右侧面板的「关联表单」区域，可选值是**当前流程版本的表单列表**（`GET /api/bpm-server/flow/:flowId/version/:versionId/forms/all`，即 docs 第 12 章的表单接口），选中后写回标准扩展属性 `flowable:formKey`，值就是表单的 `formKey`：
>
> ```xml
> <bpmn:userTask id="Activity_1aiwzsw" name="二级审批" flowable:formKey="leave_approval_opinion" />
> ```
>
> 留空表示该节点不填表单（属性不写）。`flowable:formKey` 由 `flowable-bpmn-moddle` 的 `FormSupported` 扩展定义，解析与序列化无需额外注册。运行时由后端按 `formKey` 找到对应版本的 `formSchema` + `variables` 下发，审批页据此渲染该节点的表单；因此 `formKey` 必须能在**该实例所属版本**的表单里查到，设计器在表单已失效（切换过版本 / 表单被删）时会给出提示。

- Endpoint : `GET /api/bpm-server/runtime/operations`

- 请求

无参数。

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/operations
> ```

- 响应

`data.operations` 为 `Operation[]`（系统全量操作目录）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "operations": [
>       { "code": "pass",   "name": "通过", "buttonType": "primary", "icon": "CheckCircleOutlined" },
>       { "code": "reject", "name": "拒绝", "buttonType": "danger",  "icon": "CloseCircleOutlined" },
>       { "code": "return", "name": "退回", "buttonType": "default", "icon": "RollbackOutlined" }
>     ]
>   }
> }
> ```

### 13.8 按实例查询当前任务

> 通用流程实例处理页 `/admin/process/instance?instanceId=xxx` 进入时调用。根据 `processInstanceId` 找到该实例当前 userTask（若实例已结束则返回错误）。同时服务两个入口：
>
> - **入口 1（发起）**：「发起流程」列表点「发起」→ Popconfirm 确认 → `startProcess` 创建实例 → 携带 instanceId 跳本页面
> - **入口 2（处理）**：任务列表「处理」按钮 → 用 task 字段 `processInstanceId` 跳本页面
>
> 页面用该 task 的 `formSchema` + `variables` 渲染可编辑节点表单 + 历史节点只读表单；右上角按钮由 `task.operations`（后端按 userTask 节点的 `flowable.operations` 字段展开为按钮定义子集）动态渲染，提交时按 13.6 调 `approveTask(taskId, { action: operation.code, comment, variables })`。
>
> **审批页已迁移**：`/process/instance` 现在首屏只调 [13.12 查询审批页主数据](#1312-查询审批页主数据)，切到「审批记录 / 附件 / 流程」时分别调 13.13 / 13.14 / 13.15（都按 `processInstanceId` 查询）。本接口保留给「我的任务」列表页与其他场景，审批页不再依赖。
>
> **注意**：`task.operations` 与 13.7 设计器目录的关系 —— 13.7 是「系统支持的全量目录」，`task.operations` 是 userTask 节点实际配置的子集（可能为空，表示此节点无任何操作权限）。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/current-task`

- 请求

**路径参数**

| 字段         | 类型     | 必填 | 说明           |
| ------------ | -------- | ---- | -------------- |
| `instanceId` | `String` | 是   | 流程实例 id    |

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/process/PROC-1000/current-task
> ```

- 响应

`data.task` 为 `TaskItem`（与 13.5 任务详情同结构）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "task": {
>       "id": "TASK-2001",
>       "processInstanceId": "PROC-1000",
>       "flowDefinitionId": 1,
>       "flowDefinitionName": "请假审批",
>       "flowKey": "leave",
>       "taskName": "部门经理审批",
>       "taskKey": "Task_approve",
>       "startBy": 1,
>       "startByName": "admin",
>       "assignee": "admin",
>       "assigneeName": "admin",
>       "createTime": "2026-08-15T10:00:00+08:00",
>       "variables": {},
>       "formSchema": "{...}",
>       "operations": [
>         { "code": "pass", "name": "通过", "buttonType": "primary", "icon": "CheckCircleOutlined" },
>         { "code": "reject", "name": "拒绝", "buttonType": "danger", "icon": "CloseCircleOutlined" },
>         { "code": "return", "name": "退回", "buttonType": "default", "icon": "RollbackOutlined" }
>       ],
>       "nodeHistories": [...]
>     }
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                  |
| ----------- | ------------------------------- |
| TASK-404    | 实例当前无 userTask（可能已结束） |

### 13.9 查询流程实例列表（流程查询页）

> 「流程查询」页 `/admin/process/query` 的主读取接口：不限定当前用户，按多条件分页查询**全部**流程实例（含 `running` / `completed` / `rejected` / `cancelled`）。结果按 `startTime` 降序排列。
>
> 列表项的 `currentAssignee*` / `currentTaskName` 字段由后端从运行中任务的最新一条聚合而成；`completed` / `rejected` 实例 `currentAssignee*` 为空、`endTime` 有值。

- Endpoint : `GET /api/bpm-server/runtime/process/instances`
- 权限 : `bpm:api:instance-detail`（列表是详情的入口，复用实例查看权限）

- 请求

**Query 参数**

| 字段                | 类型     | 必填 | 说明                                                                |
| ------------------- | -------- | ---- | ------------------------------------------------------------------- |
| `page`              | `Int`    | 否   | 页码，默认 `1`                                                      |
| `size`              | `Int`    | 否   | 每页条数，默认 `10`                                                 |
| `flowDefinitionId`  | `Long`   | 否   | 流程定义 id（精确匹配）                                             |
| `processInstanceId` | `String` | 否   | 流程实例 id（包含匹配，不区分大小写）                               |
| `startByName`       | `String` | 否   | 发起人用户名（包含匹配，不区分大小写）                              |
| `assigneeName`      | `String` | 否   | 当前处理人用户名（包含匹配，不区分大小写；只匹配 `running` 状态） |
| `status`            | `String` | 否   | `running` / `completed` / `rejected` / `cancelled`                  |
| `startTimeStart`    | `String` | 否   | 发起时间下界（ISO 字符串，如 `2026-08-01T00:00:00+08:00`）          |
| `startTimeEnd`      | `String` | 否   | 发起时间上界（ISO 字符串）                                          |

> 示例
> ```http
> ### 查询流程实例列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/bpm-server/runtime/process/instances?page=1&size=10&status=running&startByName=admin
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 结构：

| 字段        | 类型                       | 说明                             |
| ----------- | -------------------------- | -------------------------------- |
| `list`      | `ProcessInstanceItem[]`    | 流程实例列表，字段见上文公共资源 |
| `page`      | `Int`                      | 当前页码                         |
| `size`      | `Int`                      | 每页条数                         |
| `total`     | `Long`                     | 总记录数                         |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": "PROC-900",
>         "flowDefinitionId": 1,
>         "flowVersionId": 2,
>         "flowKey": "leave",
>         "flowDefinitionName": "请假审批",
>         "startBy": 1,
>         "startByName": "admin",
>         "startTime": "2026-08-15T10:00:00+08:00",
>         "status": "running",
>         "currentAssigneeName": "admin",
>         "currentTaskName": "部门经理审批"
>       },
>       {
>         "id": "PROC-801",
>         "flowDefinitionId": 1,
>         "flowVersionId": 2,
>         "flowKey": "leave",
>         "flowDefinitionName": "请假审批",
>         "startBy": 1,
>         "startByName": "admin",
>         "startTime": "2026-08-13T09:00:00+08:00",
>         "endTime": "2026-08-14T09:00:00+08:00",
>         "status": "completed"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 4
>   }
> }
> ```

### 13.10 认领任务（签收）

> 「我的任务」页「待认领」标签页点「签收」时调用。后端把该待认领任务的处理人置为**当前登录用户**；任务已被他人认领时返回 `409`。
>
> 认领前会校验当前登录用户**是否在该任务的候选池里**（候选用户 / 候选职务 / 候选职级，
> 谓词与「待认领」列表 13.9 完全一致，见 `countClaimableCandidates`）：
>
> - 命中 → 正常签收；
> - 没命中 → `403`（不在候选范围）；
> - 任务上压根没有候选行（节点没配候选、或候选解析出来没人，只能走指派）→ `403`。
>
> 候选标识取自 JWT（职务 id / 职级 / 角色），与列表同源：登录后岗位被调整的，需重新登录刷新 token。
>
> 签收成功后该任务从「待认领」移到「待我处理」，前端刷新列表即可。

- Endpoint : `POST /api/bpm-server/runtime/tasks/:id/claim`

- 请求

**路径参数**

| 字段 | 类型     | 必填 | 说明     |
| ---- | -------- | ---- | -------- |
| `id` | `String` | 是   | 任务 id  |

无请求体。

> 示例
> ```http
> POST {{host}}/api/bpm-server/runtime/tasks/TASK-2003/claim
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `ClaimResult`（见本章公共资源）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "taskId": "TASK-2003",
>     "processInstanceId": "PROC-902",
>     "assignee": "admin",
>     "assigneeName": "admin"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                       |
| ----------- | ------------------------------------ |
| TASK-403    | 当前用户不在该任务的候选范围内，无法认领 |
| TASK-403    | 该任务没有候选处理人，请联系管理员指派   |
| TASK-404    | 任务不存在                           |
| TASK-409    | 任务已被认领                         |

### 13.11 查询流程实例当前状态

> 「我的任务」页点「查看」时调用：返回实例**当前所在节点**、**已经走过的节点**与渲染流程图所需的版本 id。
>
> 前端拿到 `flowVersionId` 后调 [11.10 查询版本 XML](#1110-查询版本-xml) 拉 BPMN XML 渲染流程图，再按节点状态着色：
>
> - `currentTasks[].taskKey`（BPMN userTask id）→ 当前所在节点，黄色填充 + 橙色虚线边框
> - `completedNodeIds` → 已经走过的节点，绿色
> - 还没走到的连线 → 灰色虚线
>
> 与 13.8 的区别：13.8 返回的是**某一个** userTask 的完整载荷（含表单 schema / 变量），实例已结束时直接报错；本接口返回的是**实例状态**，实例已结束时 `status` 为 `completed` / `rejected`、`currentTasks` 为空数组，不报错。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/status`

- 请求

**路径参数**

| 字段         | 类型     | 必填 | 说明        |
| ------------ | -------- | ---- | ----------- |
| `instanceId` | `String` | 是   | 流程实例 id |

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/process/PROC-900/status
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为 `ProcessInstanceStatus`（见本章公共资源）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "processInstanceId": "PROC-900",
>     "flowDefinitionId": 1,
>     "flowVersionId": 10,
>     "status": "running",
>     "currentTasks": [
>       {
>         "taskKey": "Task_approve",
>         "taskName": "主管审批",
>         "assignee": "admin",
>         "assigneeName": "admin"
>       }
>     ],
>     "completedNodeIds": ["StartEvent_1", "Task_apply"]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| TASK-404    | 实例不存在或已结束 |

### 13.12 查询审批页主数据

> 审批页 `/process/instance?instanceId=xxx` **进入页面时的唯一请求**：
> 页头（流程名 / 版本 / 发起人）、申请内容、各节点表单快照、当前待办（含审批按钮）一次拿全。
>
> 其余三个 tab 的接口都**不在首屏调用**，切到对应标签时才请求（13.13 / 13.14 / 13.15）。
>
> 传 `PROC-` 前缀或裸实例 id 都可以。
>
> **前端用法**：`currentTask[].taskAssignee` 是处理人登录名，与当前登录用户比对；
> **命中才展示右侧审批区**（未命中时整个审批区隐藏，页面只读）。候选池任务还没人认领时
> `taskAssignee` 为 `null`，视为「不是我的」，需先在任务列表认领。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/detail`
- 权限 : `bpm:api:instance-detail`

- 请求

无参数（`instanceId` 走路径）。

> 示例
> ```http
> GET {{host}}/api/bpm-server/runtime/process/PROC-2001/detail
> ```

- 响应

`data` 为 `ProcessInstanceDetail`：

| 字段          | 类型                     | 说明                                                     |
| ------------- | ------------------------ | -------------------------------------------------------- |
| `processData` | `ProcessData`            | 抬头：实例 id / 流程名 / 版本 / 发起人                    |
| `processInstanceStatus` | `String`        | 实例状态：`running` / `completed` / `rejected` / `cancelled`，与 13.11 同口径 |
| `formData`    | `Array<ProcessFormData>` | 发起节点 + **已处理**的审批节点表单快照（不含当前待办）   |
| `currentTask` | `Array<ProcessCurrentTask>` | 当前待办；流程已结束时为空数组，并行 / 会签可能多个   |
| `attachmentCount` | `Number`             | 附件总数：发起 + 各审批节点上传的，**不含**表单 Upload 字段里的附件。存于 `sys_flow_instance.attachment_count`，「附件」页签首屏直接用它显示数字 |

`ProcessData`：

| 字段                 | 类型     | 说明                            |
| -------------------- | -------- | ------------------------------- |
| `processInstanceId`  | `String` | 带 `PROC-` 前缀                 |
| `processName`        | `String` | 流程名称                        |
| `processVersion`     | `Number` | 发起时使用的版本号              |
| `startBy`            | `Long`   | 发起人用户 id（Long 序列化为字符串） |
| `startByName`        | `String` | 发起人登录名                    |

`ProcessFormData`：

| 字段         | 类型                     | 说明                                                    |
| ------------ | ------------------------ | ------------------------------------------------------- |
| `nodeType`   | `String`                 | `start` 发起节点 / `approval` 审批节点                   |
| `nodeName`   | `String`                 | 节点名称，如「直接主管」「发起申请」                     |
| `nodeId`     | `String`                 | BPMN 元素 id（开始事件 id / userTask 的 taskDefinitionKey） |
| `bizTaskId`  | `Long \| null`           | 对应的业务任务 id（`biz_task.id`）；发起节点为空。**会签 / 并行时，同一个 `nodeId` 会出现多条（每人一条），列表唯一键要用它**（Long 序列化为字符串） |
| `assignee`   | `String \| null`         | 处理人登录名；发起节点是发起人，待认领 / 被自动跳过的审批节点为 `null` |
| `formSchema` | `String`                 | 该节点表单 schema（JSON 字符串，formily 结构 `{ form, schema }`）；没配表单时为 `null` |
| `variables`  | `Object<String, Object>` | 该节点提交的变量快照；未提交过为空对象。**通过**的审批节点里固定带 `comment`（审批意见）、`action`（操作编码）；驳回 / 拒绝不走引擎 `complete`，这里是空对象，意见看 `remark` |
| `approveResult` | `String \| null`      | 处理结果：`pass` / `return` / `reject` / `skip`；发起节点为空。驳回与拒绝在 `taskStatus` 上都是 3，颜色按它区分（通过绿 / 驳回黄 / 拒绝红 / 跳过灰） |
| `remark`     | `String \| null`         | 审批备注（`biz_task.remark`）；发起节点为空。与 `variables.comment` 同源，但**驳回 / 拒绝不走引擎 `complete`**，变量快照里没有 `comment`，意见只在这个字段上 —— 展示意见要优先读它，老数据再退回 `variables.comment` |

`ProcessCurrentTask`：

| 字段           | 类型               | 说明                                                     |
| -------------- | ------------------ | -------------------------------------------------------- |
| `taskId`       | `String`           | 带 `TASK-` 前缀                                           |
| `taskAssignee` | `String \| null`   | 处理人登录名；候选池未认领时为空                          |
| `taskOwner`    | `String \| null`   | 任务 owner（登录名）；代办时是原处理人                    |
| `delegated`    | `Boolean`          | 是否处于「代办中」（被委派、还没交回）。为 `true` 时 `operations` 只有一个「办理完成（交回）」 |
| `formSchema`   | `String \| null`   | 当前节点表单 schema（formily 结构 `{ form, schema }`）    |
| `operations`   | `Array<Operation>` | 可执行操作；审批页按此渲染按钮，空数组表示只能查看。运行中的任务固定附带 `transfer` 转办 / `delegate` 代办，有历史节点时还会附带 `return` 驳回 |

> **`processInstanceStatus` 是页面状态标签的唯一来源**：页头标题右侧直接渲染，
> 前端不必再调 13.11 多拿一次。取值语义：
>
> | 值 | 含义 | 页头标签 |
> | --- | --- | --- |
> | `running` | 流转中 | 进行中（蓝色） |
> | `completed` | 正常结束 | 已完成（绿色） |
> | `rejected` | 拒绝结束 | 已拒绝（红色） |
> | `cancelled` | 发起人撤销 | 已撤销（灰色） |
>
> 未识别的取值前端按灰底原样透出，避免后端新增状态时静默丢信息。
> 流程已结束时 `currentTask` 为空数组，但接口**仍返回 200**（不会 404），
> 审批区与当前节点表单都不渲染，页面呈现为只读。

> **审批意见从 `variables.comment` 读**：提交审批时 `ApprovalParams.comment` 会被写进流程变量，
> 随 `biz_task.variables` 存到该节点的快照里，所以已提交节点的 `variables` 里固定有：
>
> | 键 | 含义 |
> | --- | --- |
> | `comment` | 审批意见（驳回 / 退回时必填） |
> | `action` | 本次操作编码：`pass` / `reject` / `return` |
> | `targetTaskKey` | 退回的目标节点（仅 `return` 时有） |
>
> `nodeData`（13.13）不带 `variables`（要读表单快照请用 `formData[]`），但带 `remark`——
> 审批提交时 `comment` 同时写进 `biz_task.remark`，所以「审批记录」那一行能直接显示审批意见。

> 注意：`currentTask` **不返回节点名**（后端只给任务 id 与处理人）。
> 页头不要拼「节点名 · 流程名」，要显示节点名请用 13.13 的 `nodeData`。

> **`formSchema` 是 formily 结构**（与「表单设计器」保存的格式一致），形如：
> ```json
> {
>   "form": { "labelCol": 6, "wrapperCol": 12 },
>   "schema": {
>     "type": "object",
>     "properties": {
>       "director_advice": {
>         "type": "string",
>         "title": "直接主管意见",
>         "x-decorator": "FormItem",
>         "x-component": "Input.TextArea",
>         "x-validator": { "required": true }
>       }
>     }
>   }
> }
> ```
> 前端用 `@formily/react` 的 `SchemaField` 渲染（`form` 作为 `FormLayout` 布局属性透传），
> 只读场景走 `createForm({ readPretty: true })` 把输入组件替换成 `PreviewText`。
> `x-component` 必须是前端 `SchemaField` 已注册的组件名，新增控件需同步注册表。
>
> 表单里的校验提示（必填、长度、格式…）由 formily 自带的文案库给出，默认是英文
> （`The field value is required`）。`FormilyForm` 每次渲染会按 `intl.locale` 调
> `syncValidateLanguage`，把校验语言切到当前界面语言；项目支持的 8 种语言都有对应文案，
> 匹配不上的语言回退英文。校验提示是校验时才取文案的，所以切换语言后无需重建表单实例。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "processData": {
>       "processInstanceId": "PROC-2001",
>       "processName": "请假审批",
>       "processVersion": 1,
>       "startBy": "1",
>       "startByName": "wangwu"
>     },
>     "processInstanceStatus": "running",
>     "attachmentCount": 3,
>     "formData": [
>       {
>         "nodeType": "start",
>         "nodeName": "发起申请",
>         "nodeId": "StartEvent_1",
>         "bizTaskId": null,
>         "assignee": "wangwu",
>         "formSchema": "{\"form\":{\"labelCol\":6,\"wrapperCol\":12},\"schema\":{\"type\":\"object\",\"properties\":{\"applicant\":{\"type\":\"string\",\"title\":\"申请人\",\"x-decorator\":\"FormItem\",\"x-component\":\"Input\"}}}}",
>         "variables": { "applicant": "wangwu", "days": 2, "reason": "家中有事" }
>       }
>     ],
>     "currentTask": [
>       {
>         "taskId": "TASK-2002",
>         "taskAssignee": "wangwu",
>         "formSchema": "{\"schema\":{\"type\":\"object\",\"properties\":{\"director_advice\":{\"type\":\"string\",\"title\":\"直接主管意见\",\"x-decorator\":\"FormItem\",\"x-component\":\"Input.TextArea\"}}}}",
>         "operations": [
>           { "code": "pass", "name": "通过", "buttonType": "primary" },
>           { "code": "reject", "name": "拒绝", "buttonType": "danger" }
>         ]
>       }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| PROC-404    | 流程实例不存在 |

### 13.13 查询节点轨迹

> 审批页「审批记录」标签页使用，**切到该 tab 时才请求**。
>
> 只给「走到哪、谁处理、什么时候」，不带表单与变量（那部分在 13.12 的 `formData` 里）。
>
> 会签 / 并行时同一节点会按签核人拆成多行。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/nodes`
- 权限 : `bpm:api:instance-nodes`

- 响应

`data` 为 `ProcessNodeTrace`：抬头（同 13.12 的 `ProcessData` 字段）+ `nodeData` + `logs`。

`nodeData` 元素 `ProcessNodeData`：

| 字段         | 类型            | 说明                                                       |
| ------------ | --------------- | ---------------------------------------------------------- |
| `nodeType`   | `String`        | `startEvent` / `userTask`；自动节点是 BPMN 类型原值（`serviceTask` / `scriptTask` / `callActivity` 等） |
| `bizTaskId`  | `Long`          | 业务任务 id（`biz_task.id`）；开始节点为空                  |
| `nodeName`   | `String`        | 节点名称                                                   |
| `assignee`   | `String \| null` | 处理人登录名；待认领 / 被跳过时为空                        |
| `startTime`  | `DateTime`      | 节点到达时间（任务创建时间）                                |
| `endTime`    | `DateTime \| null` | 节点离开时间；`null` 表示仍在处理中                      |
| `taskStatus` | `Integer`       | 任务状态：0 待认领 / 1 处理中 / 2 已完成 / 3 驳回 / 5 终止 / 6 跳过；开始节点为空 |
| `remark`     | `String \| null` | 审批备注（审批意见）；跳过时是跳过原因；开始节点为空        |
| `approveResult` | `String \| null` | 处理结果：`pass` / `return` / `reject` / `skip`；开始节点 / 未处理完为空。时间轴配色按它区分：通过绿 / 驳回黄 / 拒绝红 / 转办与代办蓝（仅 `logs`）/ 跳过灰 |
| `context`    | `Object \| null` | 执行上下文（仅自动节点）：`{ input: {...}, output: {...} }`。`input` 是进入节点时的流程变量快照，`output` 是执行后新增 / 变化的变量；敏感键名（password / token …）掩码为 `******`，值超过 2000 字符截断、整份超过 16000 字符会退化成只留 input。`userTask` / 开始节点为空 |

> **自动节点**（服务任务 / 脚本任务 / 调用子流程 …）：没有 `biz_task`，数据来自 `biz_activity`。
> `nodeType` 是 BPMN 类型原值，`assignee` / `taskStatus` / `approveResult` 都为空，
> `startTime` / `endTime` 是引擎进入 / 离开该节点的时间。前端按「不是 `startEvent` / `userTask`」
> 判定，标签显示「自动执行」、处理人显示 `-`。取消掉的自动节点不返回；
> 网关 / 连线 / 结束事件不返回（没有执行语义，只会在时间轴上刷屏）。

`logs` 元素 `ProcessTaskLog`（转办 / 代办 / 驳回 / 拒绝 / 撤销，按操作时间正序）：

| 字段             | 类型             | 说明                                                          |
| ---------------- | ---------------- | ------------------------------------------------------------- |
| `action`         | `String`         | `transfer` / `delegate` / `delegate_finish` / `return` / `reject` / `cancel` |
| `actionName`     | `String`         | 展示名：转办 / 代办 / 代办完成 / 驳回 / 拒绝 / 撤销            |
| `taskName`       | `String \| null` | 发生动作的节点名；流程级撤销为空                               |
| `fromUser`       | `String`         | 操作人登录名                                                   |
| `toUser`         | `String \| null` | 接收人登录名（转办 / 代办）                                    |
| `targetNodeName` | `String \| null` | 驳回目标节点名                                                 |
| `comment`        | `String \| null` | 意见 / 说明                                                    |
| `createTime`     | `DateTime`       | 操作时间                                                       |

> **跳过要单独判**：`taskStatus = 6` 是「没有匹配到处理人，节点被自动跳过」，
> 它的 `assignee` 也是空、`endTime` 也有值，只看 `assignee` 会误显示成「待认领」，
> 只看 `endTime` 会误显示成「已完成」。前端展示为处理人 `-`，备注给跳过原因。
>
> 开始节点没有任务，`bizTaskId` / `taskStatus` / `remark` 都为空；发起备注在 13.12 的
> `formData` 发起节点变量里（`start_remark`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "processInstanceId": "PROC-2001",
>     "processName": "请假审批",
>     "processVersion": 1,
>     "startBy": "1",
>     "startByName": "wangwu",
>     "nodeData": [
>       { "nodeType": "startEvent", "nodeName": "开始", "assignee": "wangwu",
>         "startTime": "2026-11-22 02:00:32", "endTime": "2026-11-22 02:00:32",
>         "taskStatus": null, "remark": null },
>       { "nodeType": "userTask", "bizTaskId": "12", "nodeName": "直接主管",
>         "assignee": "wangwu", "startTime": "2026-11-22 02:01:10", "endTime": null,
>         "taskStatus": 1, "remark": null },
>       { "nodeType": "userTask", "bizTaskId": "13", "nodeName": "子公司 HR",
>         "assignee": null, "startTime": "2026-11-22 02:01:12", "endTime": "2026-11-22 02:01:12",
>         "taskStatus": 6, "remark": "无匹配处理人，自动跳过" }
>     ],
>     "logs": [
>       { "action": "transfer", "actionName": "转办", "taskName": "直接主管",
>         "fromUser": "lisi", "toUser": "zhaoliu", "targetNodeName": null,
>         "comment": null, "createTime": "2026-11-22 02:05:00" },
>       { "action": "return", "actionName": "驳回", "taskName": "财务复核",
>         "fromUser": "zhaoliu", "toUser": null, "targetNodeName": "直接主管",
>         "comment": "发票不全", "createTime": "2026-11-22 02:10:00" }
>     ]
>   }
> }
> ```

### 13.14 查询实例附件

> 审批页「附件」标签页使用，**切到该 tab 时才请求**。
>
> 附件按「发起 → 各审批节点」的顺序平铺，前端按 `category` 或 `nodeName` 分组。
> 每条的 `id` 形如 `ATT-12`，后缀就是 `sys_file.id`；下载走 13.17，注意去掉 `ATT-` 前缀。
>
> 列表来源：`sys_flow_instance.start_attachment_ids`（发起）+ 各 `biz_task.attachment_ids`（审批）。
> 条数与 13.12 返回的 `attachmentCount` 一致；页签上的数字首屏就用 `attachmentCount`，
> 本接口只在切到「附件」时才调。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/attachments`
- 权限 : `bpm:api:file:view`

- 响应

`data` 为 `ProcessAttachments`：抬头 + `attachementData`（**字段名是后端拼写，别改**）。

`attachementData` 元素：

| 字段           | 类型           | 说明                                                    |
| -------------- | -------------- | ------------------------------------------------------- |
| `id`           | `String`       | `ATT-<fileId>`                                          |
| `name`         | `String`       | 原始文件名                                              |
| `size`         | `Long`         | 字节数（序列化成字符串）                                |
| `category`     | `String`       | `start` 发起时上传 / `approval` 审批过程上传             |
| `uploaderId`   | `Long`         | 上传人用户 id                                           |
| `uploaderName` | `String`       | 上传人登录名                                            |
| `nodeId`       | `String`       | 节点 BPMN id；发起附件为空串                            |
| `nodeName`     | `String`       | 节点名称；发起附件为「发起申请」                        |
| `uploadedAt`   | `DateTime`     | 上传时间                                                |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "processInstanceId": "PROC-2001",
>     "processName": "请假审批",
>     "processVersion": 1,
>     "startBy": "1",
>     "startByName": "wangwu",
>     "attachementData": [
>       { "id": "ATT-5001", "name": "申请单.pdf", "size": "182000",
>         "category": "start", "uploaderId": "1", "uploaderName": "wangwu",
>         "nodeId": "", "nodeName": "发起申请", "uploadedAt": "2026-11-22 02:00:32" }
>     ]
>   }
> }
> ```

### 13.15 查询流程图（BPMN + 节点状态）

> 审批页「流程」标签页使用，**切到该 tab 时才请求**。
>
> `processData.bpmnXml` 是**该实例发起时那个版本**的 XML（重新部署不会改变老实例的流程图），
> 直接用 bpmn-js 只读渲染；`activityData` 按 `actId` 对上图形元素上色。
>
> 上色规则：`status = 0` 进行中（当前节点）、`1` 已完成、`3` 跳过（没有匹配到处理人，节点被自动跳过）、
> `4` 已拒绝（处理人点了「拒绝」，整单结束，节点框画成红色）；
> `2`（已取消，流程终止 / 撤回的残留）不上色。
> 同一 `actId` 可能多行（会签每人一行、驳回后重走），前端聚合时「有进行中就算进行中」。
>
> **userTask 的 `status` 以 `biz_task.task_status` 为准**：会签 / 并行在引擎汇总时，
> 子执行收到的是 `ACTIVITY_CANCELLED`，轨迹行会被写成 `2`，而任务其实每个人都通过了。
> 接口输出时按任务状态纠正（完成 / 驳回 → `1`，跳过 → `3`，拒绝 → `4`，撤销 / 终止 → `2`），
> 历史数据同样生效，流程图上的会签节点才能正常上色。`4` 只在接口输出里出现，不落 `biz_activity`。
>
> **跳过画虚线**：`status = 3` 的 userTask 节点框画成灰色虚线，**它两端的连线也画虚线**
> （连线由前端按 XML 的 `sourceRef` / `targetRef` 反查，接口不额外给端点）。
> 老数据（本次升级前跳过的）`status` 还是 1，前端按 `action = "skip"` 兜底识别。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/diagram`
- 权限 : `bpm:api:instance-diagram`

- 响应

`data` 为 `ProcessDiagram`：抬头 + `processId` / `processDefKey` + `processData.bpmnXml` + `activityData`。

`activityData` 元素 `ProcessActivityData`：

| 字段         | 类型              | 说明                                                          |
| ------------ | ----------------- | ------------------------------------------------------------- |
| `actId`      | `String`          | BPMN 元素 id（= Flowable activityId），bpmn-js 按它匹配元素     |
| `activityId` | `String`          | 与 `actId` 同值                                               |
| `actType`    | `String`          | `startEvent` / `userTask` / `serviceTask` / `exclusiveGateway` / `endEvent` … |
| `actName`    | `String`          | 元素名称（XML 没写 name 时等于 `actId`）                       |
| `assignee`   | `String \| null`  | 处理人登录名；开始事件返回发起人                                |
| `startTime`  | `DateTime`        | 进入节点时间                                                  |
| `endTime`    | `DateTime \| null` | 离开节点时间；进行中为空                                     |
| `status`     | `Number`          | 0 进行中 / 1 已完成 / 2 已取消 / 3 跳过 / 4 已拒绝              |
| `action`     | `String \| null`  | `pass` / `reject` / `return` / `skip`；只有 userTask 有        |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "processInstanceId": "PROC-2001",
>     "processId": "leave_request:3:8a1f",
>     "processDefKey": "leave_request",
>     "processName": "请假审批",
>     "processVersion": 1,
>     "startBy": "1",
>     "startByName": "wangwu",
>     "processData": { "bpmnXml": "<?xml version=\"1.0\" ...</bpmn:definitions>" },
>     "activityData": [
>       { "actId": "StartEvent_1", "activityId": "StartEvent_1", "actType": "startEvent",
>         "actName": "开始", "assignee": "wangwu",
>         "startTime": "2026-11-22 02:00:32", "endTime": "2026-11-22 02:00:32", "status": 1 },
>       { "actId": "Task_approve", "activityId": "Task_approve", "actType": "userTask",
>         "actName": "直接主管", "assignee": "wangwu",
>         "startTime": "2026-11-22 02:01:10", "endTime": null, "status": 0, "action": null },
>       { "actId": "Task_hr", "activityId": "Task_hr", "actType": "userTask",
>         "actName": "子公司 HR", "assignee": null,
>         "startTime": "2026-11-22 02:01:12", "endTime": "2026-11-22 02:01:12",
>         "status": 3, "action": "skip" }
>     ]
>   }
> }
> ```

### 13.16 上传附件

> **上传与审批解耦**：先上传拿到 `id`（临时态，`sys_file.status=0`），
> 提交审批时把 id 放进 13.6 的 `attachmentIds`，后端在审批事务里绑定到本次任务。
> 这样不会出现「附件传了但意见没提交」的孤儿数据；绑定失败整单回滚。
>
> 限制：单文件 ≤ 20MB，按扩展名 + 内容校验类型；已绑定的附件不能再删除。

- Endpoint : `POST /api/bpm-server/files`
- 权限 : `bpm:api:file:upload`
- Content-Type : `multipart/form-data`

- 请求

| 参数   | 类型   | 必填 | 说明       |
| ------ | ------ | ---- | ---------- |
| `file` | `File` | 是   | 文件二进制 |

> 示例
> ```http
> POST {{host}}/api/bpm-server/files
> Content-Type: multipart/form-data
>
> file=@invoice.pdf
> ```

- 响应

`data` 为 `FileInfo`：

| 字段           | 类型       | 说明                                          |
| -------------- | ---------- | --------------------------------------------- |
| `id`           | `Long`     | 附件 id，审批提交时作为 `attachmentIds` 回传   |
| `name`         | `String`   | 原始文件名                                    |
| `size`         | `Long`     | 字节数                                        |
| `contentType`  | `String`   | MIME 类型                                     |
| `ext`          | `String`   | 扩展名（小写，不含点）                        |
| `url`          | `String`   | 相对下载地址（= 13.17 的路径）                 |
| `uploaderName` | `String`   | 上传人登录名                                  |
| `createTime`   | `DateTime` | 上传时间                                      |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 12,
>     "name": "invoice.pdf",
>     "size": 183422,
>     "contentType": "application/pdf",
>     "ext": "pdf",
>     "url": "/api/bpm-server/files/12/content",
>     "uploaderName": "wangwu",
>     "createTime": "2026-11-22 22:30:11"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                       |
| ----------- | ------------------------------------ |
| FILE-400    | 文件超过大小上限 / 不支持的文件类型   |
| FILE-500    | 文件保存失败                         |

> **表单里的 Upload 字段**：表单设计器产出的 `Upload` 不走 `action`，前端统一调本接口上传，
> 字段值是 `[{ id, name, url, size, contentType, ext }]`（`id` 即 `sys_file.id`，`url` 为上面的下载地址）。
> 提交时前端会把表单值里所有附件 id 收集成 `extAttachmentIds` 一起传（发起 13.3 / 审批 13.6），
> 后端复用「绑定附件」的逻辑把它们绑到实例 / 任务上（`sys_file.biz_type`）—— 这类文件才算「已绑定」，
> 不写 `start_attachment_ids` / `biz_task.attachment_ids` 列，也不进「附件」页、不计入 `attachment_count`
> （它们属于表单内容，不是随附附件）；
> 不传的话它们仍是临时态，会被 `bpm.file.temp-retention-hours`（默认 24 小时）的清理任务删掉。
> 注意同一附件只能绑一次：若表单值里回填了上一轮已绑定的附件，后端会返回 `FILE-409`。

### 13.17 下载 / 预览附件内容

> 审批页附件列表与表单只读态里点文件名会弹预览框：图片 / PDF / 音视频 / 文本走 `inline=true` 在框内渲染，
> 标题栏右侧可「放大」铺满视口（再点还原）、「下载」走默认地址（`Content-Disposition: attachment`）。
> 浏览器渲染不了的（Office、压缩包、大于 2MB 的文本）不弹框，点文件名直接下载。
> `inline=true` 时按内联返回，图片 / PDF / 文本在浏览器里可直接预览。
> 预览框里的 PDF 是先把响应读成 blob 再交给浏览器内置查看器（`blob:` 地址）：
> 附件接口带 Spring Security 默认的 `X-Frame-Options: DENY`，iframe 直连会被浏览器拦成破损图标，
> 走 blob 既不触发这条限制，服务端也不用为预览放宽安全头。

- Endpoint : `GET /api/bpm-server/files/:id/content`
- 权限 : `bpm:api:file:view`

- 请求

| 参数     | 位置  | 必填 | 说明                            |
| -------- | ----- | ---- | ------------------------------- |
| `id`     | path  | 是   | `sys_file.id`（纯数字，不带 `ATT-`） |
| `inline` | query | 否   | `true` 内联预览；默认下载        |

- 响应

二进制流；`Content-Disposition` 的 filename 按 RFC 5987 编码（中文名不乱码），
`Content-Type` 取文件真实类型，异常值降级为 `application/octet-stream`。

### 13.18 删除临时附件

> 只对**未绑定**的临时附件有效（上传后反悔、或前端移除草稿时调用）。
> 已绑定到实例 / 任务的附件返回 `FILE-409`；未提交的临时附件后端也有清理任务兜底。

- Endpoint : `DELETE /api/bpm-server/files/:id`
- 权限 : `bpm:api:file:delete`

- 响应

`data` 为空。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| FILE-404    | 附件不存在或已被删除        |
| FILE-409    | 附件已被使用，不能删除      |

### 13.19 查询驳回目标节点

> 审批页点「驳回」时先调本接口拿可选节点，再打开选择弹窗：只列该实例**已经走过**的 userTask
> （同一节点被驳回过多次只保留最近一次，按完成时间倒序），不含当前待办节点。
> 不传目标节点直接驳回时，后端也按同一份数据取「最近完成的那一个」。

- Endpoint : `GET /api/bpm-server/runtime/process/:instanceId/return-targets`
- 权限 : `bpm:api:instance-detail`

- 响应

`data` 为 `ReturnTarget[]`：

| 字段           | 类型             | 说明                                                        |
| -------------- | ---------------- | ----------------------------------------------------------- |
| `taskKey`      | `String`         | 节点定义 key；驳回时作为 `targetTaskKey` 回传                |
| `taskName`     | `String`         | 节点名称                                                    |
| `assignee`     | `String \| null` | 该节点最近一次的处理人登录名                                |
| `completeTime` | `DateTime`       | 该节点最近一次的完成时间                                    |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     { "taskKey": "Task_finance", "taskName": "财务复核", "assignee": "zhaoliu",
>       "completeTime": "2026-11-22 09:30:00" },
>     { "taskKey": "Task_manager", "taskName": "直接主管", "assignee": "lisi",
>       "completeTime": "2026-11-22 09:10:00" }
>   ]
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| PROC-404    | 流程实例不存在 |

### 13.20 撤销流程实例

> 审批页页头「撤销流程」按钮调用。**只有发起人**能撤销；流程已结束时返回 `TASK-412`。
> 撤销后实例置「已撤销」（`cancelled`），未办任务全部收尾（`biz_task.task_status = 4`），
> 并在流转日志里留一条 `cancel`。

- Endpoint : `POST /api/bpm-server/runtime/process/:instanceId/cancel`
- 权限 : `bpm:api:instance-detail`（接口层放开，业务层校验「必须是发起人」）

- 请求

| 字段      | 类型     | 必填 | 说明                     |
| --------- | -------- | ---- | ------------------------ |
| `comment` | `String` | 否   | 撤销原因（≤ 500 字）     |

- 响应

`data` 为 `ApprovalResult`（`action = cancel`、`finished = true`）。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| PROC-404    | 流程实例不存在              |
| TASK-403    | 只有发起人可以撤销流程      |
| TASK-412    | 流程已结束，不能撤销        |

---

## 14. MFA 多因子认证 (`/api/mfa`)

> 个人设置页 `/account/settings` 的「多因素认证」区块使用本组接口。前端硬编码三种因子类型 (`TOTP` / `EMAIL` / `PHONE`)，通过 `GET /api/mfa-server/factors` 拉取当前用户已绑定列表；后端**只返回已绑定**因子，前端对未在列表中的类型视为「未绑定」。
>
> **绑定流程**（两步）：
> 1. `POST /api/mfa-server/enroll` —— 发起绑定。TOTP 返回 `secret` + `otpauthUri` 用于生成二维码；EMAIL/PHONE 在 mock 环境下随响应一并返回 `devCode`（演示用，生产环境由真实邮件/短信通道投递）。
> 2. `POST /api/mfa-server/enroll/verify` —— 用户录入 Authenticator / 邮箱 / 短信的 6 位动态码，校验通过后将因子从 `待激活 (status=2)` 切换为 `已绑定 (status=1)`。
>
> **解绑流程**（两步）：
> 1. `POST /api/mfa-server/unbind/send-code` —— 解绑前发送验证码。TOTP 不真发码（用户直接从 Authenticator 取当前动态码）；EMAIL/PHONE 走真实投递通道（mock 环境下随响应一并返回 `devCode`）。
> 2. `POST /api/mfa-server/unbind` —— 用户录入 6 位码，校验通过后**物理删除**该类型已绑定因子记录。
>
> **关键不变量**：
>
> - 同一用户同一类型最多一条「已绑定 (status=1)」记录。
>
> - 发起新的 `enroll` 会清掉该类型历史「待激活 (status=2)」孤儿记录。
>
> - 未登录访问任意端点 → `401`。
>
> - 所有 mock 实现位于 `mock/mfa.ts`，与本节字段命名严格一致（特别是解绑端点使用 `factorType` 而非 `type`）。

### 公共资源

#### `Factor`

| 字段          | 类型           | 说明                                                                                       |
| ------------- | -------------- | ------------------------------------------------------------------------------------------ |
| `id`          | `Long`         | 因子主键                                                                                   |
| `factorType`  | `FactorType`   | 因子类型                                                                                   |
| `factorName`  | `String`       | 因子名称（如 `iPhone 15` / `邮箱验证码` / `短信验证码`）                                  |
| `target`      | `String?`      | 因子目标：TOTP 写设备名、EMAIL 写邮箱、PHONE 写手机号                                      |
| `status`      | `FactorStatus` | 因子状态（仅 `1` 会出现在 `GET /factors` 响应中）                                          |
| `enrolledAt`  | `Date?`        | 激活时间（`status=1` 时有值）                                                              |
| `lastUsedAt`  | `Date?`        | 最近一次用于校验登录的时间（可选）                                                         |
| `createTime`  | `Date`         | 创建时间                                                                                   |
| `updateTime`  | `Date`         | 更新时间                                                                                   |

#### `FactorType`

| 取值     | 说明                                       |
| -------- | ------------------------------------------ |
| `TOTP`   | 基于时间的一次性密码（Google / 微软 Authenticator） |
| `EMAIL`  | 邮箱验证码                                 |
| `PHONE`  | 短信验证码                                 |

#### `FactorStatus`

| 取值 | 名称       | 说明                                       |
| ---- | ---------- | ------------------------------------------ |
| `0`  | 禁用       | 已停用（保留字段，列表接口不返回）         |
| `1`  | 已绑定     | 当前用户在用                                |
| `2`  | 待激活     | 已发起 enroll 还未 verify（保留字段，列表接口不返回） |

### 14.1 查询已绑定因子

> 列出当前用户**已绑定**（`status=1`）的因子列表。前端对硬编码的三种类型，凡不在响应中出现的视为「未绑定」。

- Endpoint : `GET /api/mfa-server/factors`
- 鉴权 : 必须已登录

- 请求

无 body / 无 query。

> 示例
> ```http
> ### 查询已绑定因子
> @host = http://auth.tjava.com
>
> GET {{host}}/api/mfa-server/factors
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段      | 类型           | 必填 | 说明                                                                       |
| --------- | -------------- | ---- | -------------------------------------------------------------------------- |
| `success` | `Boolean`      | 是   | 是否成功                                                                   |
| `data`    | `Factor[]`     | 是   | 已绑定因子列表（仅含 `status=1`），前端按 `factorType` 判断「已/未绑定」   |

未登录 → HTTP `401`，响应体：

> ```json
> {
>   "success": false,
>   "errorCode": "401",
>   "errorMessage": "请先登录"
> }
> ```

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "factorType": "TOTP",
>       "factorName": "iPhone 15",
>       "target": "iPhone 15",
>       "status": 1,
>       "enrolledAt": "2026-08-01T09:00:00+08:00",
>       "createTime": "2026-08-01T09:00:00+08:00",
>       "updateTime": "2026-08-01T09:00:00+08:00"
>     },
>     {
>       "id": 2,
>       "factorType": "EMAIL",
>       "factorName": "邮箱验证码",
>       "target": "admin@tjava.local",
>       "status": 1,
>       "enrolledAt": "2026-08-15T10:00:00+08:00",
>       "createTime": "2026-08-15T10:00:00+08:00",
>       "updateTime": "2026-08-15T10:00:00+08:00"
>     }
>   ]
> }
> ```

### 14.2 发起绑定（enroll）

> 第一步：发起绑定。后端按 `type` 生成 challenge：
>
> - `TOTP`：生成 Base32 随机密钥（16 位），返回 `secret` + `otpauthUri`，前端据此渲染二维码。
> - `EMAIL` / `PHONE`：通过邮件/短信通道投递 6 位验证码（mock 直接随响应返回 `devCode`，仅用于演示环境）。
>
> 调用即在 `sys_mfa_factor` 表插入一条 `status=2`（待激活）记录。同一用户同一类型的旧「待激活」记录会被清掉，避免残留孤儿。

- Endpoint : `POST /api/mfa-server/enroll`
- 鉴权 : 必须已登录

- 请求

| 字段    | 类型         | 必填 | 说明                                                                                                   |
| ------- | ------------ | ---- | ------------------------------------------------------------------------------------------------------ |
| `type`  | `FactorType` | 是   | 要绑定的因子类型                                                                                       |
| `target`| `String?`   | 否   | 目标邮箱 / 手机号（仅 `EMAIL` / `PHONE` 有意义）。不传则后端用当前用户的默认邮箱 / 手机号              |

> 示例（TOTP）
> ```http
> POST {{host}}/api/mfa-server/enroll
> Content-Type: application/json
>
> {
> "type": "TOTP"
> }
> ```
>
> 示例（EMAIL）
> ```http
> POST {{host}}/api/mfa-server/enroll
> Content-Type: application/json
>
> {
> "type": "EMAIL"
> }
> ```

- 响应

| 字段           | 类型           | 必填 | 说明                                                                                                              |
| -------------- | -------------- | ---- | ----------------------------------------------------------------------------------------------------------------- |
| `data.factorId`      | `Long`        | 是   | 本次 enroll 生成的因子主键，传给 [14.3](#143-校验并激活因子) 作为入参                                            |
| `data.factorType`    | `FactorType`  | 是   | 与请求 `type` 一致                                                                                                |
| `data.target`        | `String?`     | 否   | 因子目标：TOTP 为 `Authenticator`；EMAIL/PHONE 为发码目标                                                        |
| `data.secret`        | `String?`     | 否   | 仅 `TOTP` 返回：Base32 编码的 16 位密钥                                                                          |
| `data.otpauthUri`    | `String?`     | 否   | 仅 `TOTP` 返回：形如 `otpauth://totp/tjava:user-1?secret=...&issuer=tjava`，前端用其渲染二维码                  |
| `data.devCode`       | `String?`     | 否   | 仅 mock 环境 `EMAIL` / `PHONE` 返回：当前发往 `target` 的 6 位验证码，用于演示；生产环境由真实通道投递，不返回 |

- 失败

| `errorCode`     | `errorMessage` |
| --------------- | -------------- |
| `MFA-TYPE-INVALID` | 不支持的因子类型 |
| `401`               | 请先登录       |

> 示例（TOTP 成功）
> ```json
> {
>   "success": true,
>   "data": {
>     "factorId": 101,
>     "factorType": "TOTP",
>     "target": "Authenticator",
>     "secret": "JBSWY3DPEHPK3PXP",
>     "otpauthUri": "otpauth://totp/tjava:user-1?secret=JBSWY3DPEHPK3PXP&issuer=tjava"
>   }
> }
> ```
>
> 示例（EMAIL 成功，mock 环境）
> ```json
> {
>   "success": true,
>   "data": {
>     "factorId": 102,
>     "factorType": "EMAIL",
>     "target": "admin@tjava.local",
>     "devCode": "385127"
>   }
> }
> ```

### 14.3 校验并激活因子

> 第二步：用户录入 Authenticator / 邮箱 / 短信的 6 位动态码，前端提交给本端点校验。校验通过后将该因子从 `status=2` 切到 `status=1`，写入 `enrolledAt`。
>
> mock 不真校验，**任意 6 位数字均通过**；生产环境按因子类型校验（TOTP 走 RFC 6238，EMAIL/PHONE 与发码记录比对）。

- Endpoint : `POST /api/mfa-server/enroll/verify`
- 鉴权 : 必须已登录

- 请求

| 字段      | 类型     | 必填 | 说明                                          |
| --------- | -------- | ---- | --------------------------------------------- |
| `factorId`| `Long`   | 是   | [14.2](#142-发起绑定enroll) 返回的因子主键 |
| `code`    | `String` | 是   | 6 位数字动态码（前端正则 `^\d{6}$` 预校验）  |

> 示例
> ```http
> POST {{host}}/api/mfa-server/enroll/verify
> Content-Type: application/json
>
> {
> "factorId": 101,
> "code": "385127"
> }
> ```

- 响应

| 字段                | 类型      | 必填 | 说明                                                                       |
| ------------------- | --------- | ---- | -------------------------------------------------------------------------- |
| `success`           | `Boolean` | 是   | 是否成功                                                                   |
| `data`              | `Factor`   | 是   | 激活后的因子对象（`status=1`，含 `enrolledAt`）                            |

- 失败

| `errorCode`         | `errorMessage`             |
| ------------------- | -------------------------- |
| `MFA-CODE-INVALID`  | 验证码格式错误（6 位数字） |
| `MFA-FACTOR-NOT-FOUND` | 因子不存在               |
| `401`               | 请先登录                   |

> 示例（成功）
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 101,
>     "factorType": "TOTP",
>     "factorName": "Authenticator",
>     "target": "Authenticator",
>     "status": 1,
>     "enrolledAt": "2026-09-07T10:00:00+08:00",
>     "createTime": "2026-09-07T09:58:00+08:00",
>     "updateTime": "2026-09-07T10:00:00+08:00"
>   }
> }
> ```

### 14.4 解绑前发送验证码

> 解绑流程的第一步：发送验证码。
>
> - `TOTP`：不真发码，用户直接从 App 取当前显示的 6 位动态码即可。
> - `EMAIL` / `PHONE`：通过真实邮件/短信通道投递（mock 直接随响应返回 `devCode`，仅用于演示）。
>
> 若该类型尚未绑定，本端点返回 `MFA-FACTOR-NOT-FOUND`。

- Endpoint : `POST /api/mfa-server/unbind/send-code`
- 鉴权 : 必须已登录

- 请求

| 字段    | 类型         | 必填 | 说明         |
| ------- | ------------ | ---- | ------------ |
| `type`  | `FactorType` | 是   | 要解绑的因子类型 |

> 示例
> ```http
> POST {{host}}/api/mfa-server/unbind/send-code
> Content-Type: application/json
>
> {
> "type": "EMAIL"
> }
> ```

- 响应

| 字段                  | 类型           | 必填 | 说明                                                                                                          |
| --------------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| `data.factorType`     | `FactorType`   | 是   | 与请求 `type` 一致                                                                                            |
| `data.sentTo`         | `String`       | 是   | 验证码投递目标：TOTP 为 `Authenticator` 或因子自身 `target`；EMAIL/PHONE 为邮箱/手机号                       |
| `data.devCode`        | `String?`      | 否   | 仅 mock 环境 `EMAIL` / `PHONE` 返回：当前发往 `sentTo` 的 6 位验证码，用于演示；生产环境由真实通道投递，不返回 |

- 失败

| `errorCode`         | `errorMessage`             |
| ------------------- | -------------------------- |
| `MFA-TYPE-INVALID`  | 不支持的因子类型           |
| `MFA-FACTOR-NOT-FOUND` | 该类型因子尚未绑定       |
| `401`               | 请先登录                   |

> 示例（TOTP）
> ```json
> {
>   "success": true,
>   "data": {
>     "factorType": "TOTP",
>     "sentTo": "iPhone 15"
>   }
> }
> ```
>
> 示例（EMAIL，mock 环境）
> ```json
> {
>   "success": true,
>   "data": {
>     "factorType": "EMAIL",
>     "sentTo": "admin@tjava.local",
>     "devCode": "255018"
>   }
> }
> ```

### 14.5 校验验证码并解绑

> 解绑流程的第二步：用户录入 6 位动态码，前端提交校验。校验通过后**物理删除**该类型 `status=1` 的因子记录。
>
> 与 [14.3](#143-校验并激活因子) 的区别：本端点使用 `factorType`（不是 `factorId`）定位因子，并执行删除而不是激活。
>
> **mock 不真校验，任意 6 位数字均通过**；生产环境按因子类型校验（TOTP 走 RFC 6238，EMAIL/PHONE 与发码记录比对）。

- Endpoint : `POST /api/mfa-server/unbind`
- 鉴权 : 必须已登录

- 请求

| 字段         | 类型         | 必填 | 说明                                                                                                  |
| ------------ | ------------ | ---- | ----------------------------------------------------------------------------------------------------- |
| `factorType` | `FactorType` | 是   | 要解绑的因子类型（**注意：与 [14.4](#144-解绑前发送验证码) 的 `type` 不同，本端点使用 `factorType`**） |
| `code`       | `String`     | 是   | 6 位数字动态码（前端正则 `^\d{6}$` 预校验）                                                            |

> 示例
> ```http
> POST {{host}}/api/mfa-server/unbind
> Content-Type: application/json
>
> {
> "factorType": "EMAIL",
> "code": "255018"
> }
> ```

- 响应

| 字段                | 类型           | 必填 | 说明                                          |
| ------------------- | -------------- | ---- | --------------------------------------------- |
| `success`           | `Boolean`      | 是   | 是否成功                                      |
| `data.factorType`   | `FactorType`   | 是   | 被解绑的因子类型                              |
| `data.removedId`    | `Long`         | 是   | 被删除的因子主键（`Factor.id`）                |

- 失败

| `errorCode`         | `errorMessage`             |
| ------------------- | -------------------------- |
| `MFA-CODE-INVALID`  | 验证码格式错误（6 位数字） |
| `MFA-FACTOR-NOT-FOUND` | 该类型因子尚未绑定       |
| `401`               | 请先登录                   |

> 示例（成功）
> ```json
> {
>   "success": true,
>   "data": {
>     "factorType": "EMAIL",
>     "removedId": 2
>   }
> }
> ```

---

## 15. OAuth2 授权 + MFA 强制 (`/api/auth-server/oauth2/mfa`)

> OAuth2 授权链路下，服务端对所有登录强制要求 TOTP 二步校验。`POST /api/login` 不再直接写登录态 —— 改返回 `MFA-TOTP-REQUIRED` / `MFA-TOTP-SETUP-REQUIRED` 把会话停在「pending-login」状态，前端走完本节两步骤才算登录成功。
>
> 与 [§14](#14-mfa-多因子认证-apimfa) 的差别：§14 是「已登录用户在个人设置页管理 MFA」的接口（`/api/mfa-server/**`）；本节是「未登录用户在登录流程中完成 TOTP 校验」的接口（`/api/auth-server/oauth2/mfa/**`）。两个命名空间共享同一份因子存储，但鉴权状态不同 —— §14 要求已登录，本节要求处于 pending-login 状态。
>
> **关键不变量**：
>
> - 调用本节任意端点前，**必须先调用** [§1.3 `POST /api/login`](#13-登录) 通过用户名密码 —— 否则返回 `MFA-NO-PENDING-LOGIN`。
> - 业务错误码一律走 HTTP `200` + `success: false`，前端按 `errorCode` 分支处理，不走全局 401 拦截器。
> - 二次校验成功后，服务端把 pending-login 状态升级为正式登录态（写 `JSESSIONID`），`data` 回传 SavedRequest URL（无 SavedRequest 时为空串）。

### 15.1 二次校验 TOTP

> 同一端点承担两种用途（由请求体 `enroll` 字段区分）：
>
> - `enroll=false`（默认）：用户已绑定 TOTP。`factorId` 取自 [§1.3](#13-登录) `MFA-TOTP-REQUIRED` 响应 `data`（BOUND `factorId`）。仅校验，不动因子状态。
> - `enroll=true`：用户未绑定 TOTP。`factorId` 取自 [§15.2](#152-登录流程代理因子绑定) enroll 响应（PENDING `factorId`）。校验通过后把因子从 `status=2`（待激活）切到 `status=1`（已绑定），完成「激活 + 二次校验」合一。
>
> 前提：必须先调 [§1.3 `POST /api/login`](#13-登录) 通过用户名密码，服务端把 pending-role 写入会话。
>
> mock 不真校验 TOTP 动态码，输入任意 6 位数字均通过。

- Endpoint : `POST /api/auth-server/oauth2/mfa/totp/verify`
- 鉴权 : 必须处于 pending-login 状态（刚刚通过用户名密码）

- 请求

`Content-Type: application/json`

| 字段      | 类型      | 必填 | 说明                                                                                                                  |
| --------- | --------- | ---- | --------------------------------------------------------------------------------------------------------------------- |
| `factorId`| `Long`    | 是   | 因子主键。`enroll=true` 时来自 [§15.2](#152-登录流程代理因子绑定) 的 PENDING 因子；`enroll=false` 时来自 [§1.3](#13-登录) 响应的 BOUND 因子 |
| `code`    | `String`  | 是   | Authenticator 当前显示的 6 位动态码（前端正则 `^\d{6}$` 预校验）                                                    |
| `enroll`  | `Boolean` | 否   | `true` = 把 PENDING 因子激活并写登录态；`false`（默认）= 仅校验已有 BOUND 因子                                       |

> 示例（REQUIRED 模式，已绑定 TOTP）
> ```http
> POST {{host}}/api/auth-server/oauth2/mfa/totp/verify
> Content-Type: application/json
>
> {
>   "factorId": 1,
>   "code": "385127"
> }
> ```
>
> 示例（SETUP 模式，合并激活 + 校验）
> ```http
> POST {{host}}/api/auth-server/oauth2/mfa/totp/verify
> Content-Type: application/json
>
> {
>   "factorId": 101,
>   "code": "385127",
>   "enroll": true
> }
> ```

- 响应（成功）

| 字段      | 类型      | 必填 | 说明                                                                                  |
| --------- | --------- | ---- | ------------------------------------------------------------------------------------- |
| `success` | `Boolean` | 是   | `true`                                                                                |
| `data`    | `String`  | 是   | SavedRequest URL（无 SavedRequest 时为空串）。前端 `window.location.href = data || '/'` |

成功响应同 [§1.3](#13-登录) 登录成功响应同形 —— 后端同时写 `JSESSIONID`，前端跳转 `data` 或 `/`。

> 示例
> ```json
> {
>   "success": true,
>   "data": "/admin?welcome=1"
> }
> ```

- 失败

| `errorCode`             | `errorMessage`                       | 触发条件                                                  |
| ----------------------- | ------------------------------------ | --------------------------------------------------------- |
| `MFA-CODE-INVALID`      | 验证码格式错误（6 位数字）           | `code` 不匹配 `^\d{6}$` 或缺失                            |
| `MFA-NO-PENDING-LOGIN`  | 登录会话已过期，请重新输入用户名密码 | 未先调 [§1.3](#13-登录) 或 pending-role 已过期            |
| `MFA-TOTP-VERIFY-FAILED`| 因子不存在                           | `factorId` 不存在                                         |
| `MFA-TOTP-VERIFY-FAILED`| 因子状态不允许 enroll                | `enroll=true` 但因子不是 `status=2`（PENDING）            |
| `MFA-TOTP-VERIFY-FAILED`| TOTP 因子未处于已绑定状态            | `enroll=false` 但因子不是 TOTP `status=1`（BOUND）        |

> 示例（因子不存在）
> ```json
> {
>   "success": false,
>   "errorCode": "MFA-TOTP-VERIFY-FAILED",
>   "errorMessage": "因子不存在",
>   "showType": 2,
>   "data": null
> }
> ```

### 15.2 登录流程代理因子绑定

> 当 [§1.3](#13-登录) 返回 `MFA-TOTP-SETUP-REQUIRED` 时被前端调用，拿到 PENDING `factorId` + `secret` + `otpauthUri`，渲染二维码让用户扫码。扫码完成后调 [§15.1](#151-二次校验-totp)（`enroll=true`）完成「激活 + 二次校验」合一。
>
> 行为与 [§14.2](#142-发起绑定enroll) 一致 —— 清掉同类型历史 PENDING 孤儿、分配新 `factorId`（`status=2`）、按类型生成 challenge。命名空间不同（`/api/auth-server/oauth2/mfa/**`）便于网关 / 前端拦截器统一处理 OAuth2 链路上的 MFA 端点。

- Endpoint : `POST /api/auth-server/oauth2/mfa/factors/enroll`
- 鉴权 : 必须处于 pending-login 状态（刚刚通过用户名密码）

- 请求

`Content-Type: application/json`

| 字段    | 类型         | 必填 | 说明                                                                                              |
| ------- | ------------ | ---- | ------------------------------------------------------------------------------------------------- |
| `type`  | `FactorType` | 是   | 要绑定的因子类型。OAuth2 登录链路固定传 `TOTP`（EMAIL/PHONE 的二步需要外发码，登录场景下不可行） |
| `target`| `String?`    | 否   | 目标邮箱 / 手机号。OAuth2 登录链路不传（仅 TOTP 生效）                                            |

> 示例
> ```http
> POST {{host}}/api/auth-server/oauth2/mfa/factors/enroll
> Content-Type: application/json
>
> {
>   "type": "TOTP"
> }
> ```

- 响应（成功）

字段同 [§14.2](#142-发起绑定enroll) 响应 `data`（`Mfa.EnrollStart`）：

| 字段           | 类型           | 必填 | 说明                                                                                                |
| -------------- | -------------- | ---- | --------------------------------------------------------------------------------------------------- |
| `data.factorId`| `Long`         | 是   | 本次 enroll 生成的 PENDING 因子主键，传给 [§15.1](#151-二次校验-totp) 作为 `factorId`，并以 `enroll=true` 合一激活 |
| `data.factorType` | `FactorType` | 是   | 与请求 `type` 一致                                                                                  |
| `data.target`  | `String?`      | 否   | TOTP 时固定为 `Authenticator`                                                                       |
| `data.secret`  | `String?`      | 否   | TOTP 专用：Base32 编码的 16 位密钥，供前端 fallback 让用户手动录入 Authenticator                     |
| `data.otpauthUri`| `String?`    | 否   | TOTP 专用：形如 `otpauth://totp/tjava:user-1?secret=...&issuer=tjava`，前端用其渲染二维码            |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "factorId": 101,
>     "factorType": "TOTP",
>     "target": "Authenticator",
>     "secret": "JBSWY3DPEHPK3PXP",
>     "otpauthUri": "otpauth://totp/tjava:user-1?secret=JBSWY3DPEHPK3PXP&issuer=tjava"
>   }
> }
> ```

- 失败

| `errorCode`            | `errorMessage`                       | 触发条件                                       |
| ---------------------- | ------------------------------------ | ---------------------------------------------- |
| `MFA-TYPE-INVALID`     | 不支持的因子类型                     | `type` 不是 `TOTP` / `EMAIL` / `PHONE`         |
| `MFA-NO-PENDING-LOGIN` | 登录会话已过期，请重新输入用户名密码 | 未先调 [§1.3](#13-登录) 或 pending-role 已过期 |

---

## 16. 系统管理 (`/api/system`)

> 新版 RBAC「系统管理」模块的全部接口，覆盖 `/system/*` 下的部门、职务、岗位、用户、角色、权限 6 个主体，以及 4 组绑定关系。
>
> 与老版 `/api/user`、`/api/role`、`/api/permission`（见 [§2](#2-用户管理-apiuser) / [§3](#3-角色管理-apirole) / [§6](#6-权限管理-apipermission)）是两套独立实现，**数据互不相通，不要混用**。
>
> 前端服务层封装在 `src/services/system/`（`depts` / `positions` / `posts` / `users` / `roles` / `permissions` / `menus` / `relations` / `tenants`），类型定义在 `src/services/system/typings.d.ts`。
>
> [16.10 商户管理](#1610-商户管理-apisystemtenant) 是平台侧的商户（租户）维护，前端是顶级菜单 `/tenants`，不属于 `/system/*` 子菜单。
>
> [16.11 岗位管理](#1611-岗位管理-apisystempost) 是「部门 + 职务」的组合，用户挂的是岗位，权限链路是**用户 → 岗位 → 角色 → 权限**。

### 16.0 公共约定

**统一响应包裹**

成功：

```json
{ "success": true, "data": {} }
```

失败 —— HTTP 状态码仍是 `200`，用 `success: false` 表达业务错误：

```json
{
  "success": false,
  "errorCode": "DEPT-409",
  "errorMessage": "部门编码已存在",
  "showType": 2
}
```

`src/requestErrorConfig.ts` 的 `errorThrower` / `errorHandler` 会把 `errorMessage` 弹成 toast 并 reject Promise；页面层只需 catch 住，不必重复提示。

**错误码命名**

统一 `{实体}-{状态码}`：

| 前缀               | 实体          | 归属章节                                             |
| ------------------ | ------------- | ---------------------------------------------------- |
| `DEPT-`            | 部门          | [16.1](#161-部门管理-apisystemdept)                 |
| `POSITION-`        | 职务          | [16.2](#162-职务管理-apisystemposition)             |
| `USER-`            | 用户          | [16.3](#163-用户管理-apisystemuser)                 |
| `ROLE-`            | 角色          | [16.4](#164-角色管理-apisystemrole)                 |
| `PERM-`            | 权限          | [16.5](#165-权限管理-apisystempermission)           |
| `USER-POST-`       | 用户-岗位     | [16.6](#166-用户-岗位-apisystemuser-post)           |
| `POST-ROLE-`       | 岗位-角色     | [16.7](#167-岗位-角色-apisystempost-role)           |
| `USER-EXTRA-ROLE-` | 用户-额外角色 | [16.8](#168-用户-额外角色-apisystemuser-extra-role) |
| `ROLE-PERM-`       | 角色-权限     | [16.9](#169-角色-权限-apisystemrole-perm)           |
| `TENANT-`         | 商户          | [16.10](#1610-商户管理-apisystemtenant)              |
| `POST-`            | 岗位          | [16.11](#1611-岗位管理-apisystempost)               |

后缀含义：`400` 参数缺失或引用的上级不存在、`404` 目标记录不存在、`409` 唯一键冲突或被其他记录引用。

**分页**

分页列表统一返回 `data: { list, page, size, total }`，`page` 从 `1` 开始，`size` 默认 `10`。

**全量接口**

下拉选择用的全量接口统一为 `GET /api/sys-server/{实体}/all`，返回**扁平数组**（不分页、不组树），并带冗余展示字段（`deptName` / `posName` 等），可直接当 label 用。

**树结构**

只有 [16.1.1](#1611-查询部门树) 和 [16.5.7](#1657-查询当前用户菜单树) 直接返回 `children` 嵌套；**权限树由前端按父级字段自行拼装**：

| 实体              | 父级字段   | 顶级表示 |
| ----------------- | ---------- | -------- |
| 部门 `dept`       | `parentId` | `0`      |
| 权限 `permission` | `parentId` | `null`   |

> 职务（`position`）是最初的**扁平字典**，没有上下级；「部门 + 职务」的关系放在岗位（`post`）里，岗位也是扁平列表（按部门筛选）。
> 因此前端只剩 `buildPermissionTree` / `toDeptTreeOptions` 两个树工具函数（`src/pages/system/utils.ts`）。

**数据关系**

```
dept ──1:N── user
 │
 └──1:N── post ──N:M── role ──N:M── permission
            │                 │      (menu / api / button)
            └──N:M── user      │
                               │
user ──N:M── role        (user_extra_role，额外角色，可带过期时间)

post ──N:1── position    (职务是字典：名称 + 编码，可被多个部门的岗位复用)
```

- 用户的角色来源有两条：**岗位带来的角色**（`post_role`）+ **额外角色**（`user_extra_role`）
- 用户的有效权限 = 上述两类角色所拥有权限的并集（`role_perm`）
- 用户与岗位都只能挂在部门下：用户建号时必填 `deptId`，没部门的用户不能分配岗位

**绑定关系是单条粒度**

4 组绑定关系（`user_post` / `post_role` / `user_extra_role` / `role_perm`）的增删都是单条粒度。其中 **`role_perm` 额外提供了批量保存接口**（见 [16.9.4](#1694-批量保存角色权限)）：角色授权面板里的「保存」一次请求同步全部权限，其余三组仍是前端逐条调用 `POST` / `DELETE`。

---

### 16.1 部门管理 (`/api/sys-server/dept`)

> 部门是组织树（`parentId` 自引用，`0` 表示顶级）。

#### 16.1.1 查询部门树

> 一次性返回整棵部门树（含 `children` 嵌套），是部门管理页的主读取接口。**不分页**。

- Endpoint : `GET /api/sys-server/depts`

- 请求

无

> 示例
> ```http
> ### 查询部门树
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/depts
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为部门树根节点数组。

**`Dept` 字段**：

| 字段       | 类型     | 必填 | 说明                                     |
| ---------- | -------- | ---- | ---------------------------------------- |
| `id`       | `Long`   | 是   | 部门主键                                 |
| `parentId` | `Long`   | 是   | 上级部门 id，`0` 表示顶级                 |
| `deptName` | `String` | 是   | 部门名称                                 |
| `deptCode` | `String` | 是   | 部门编码（全局唯一）                     |
| `shortName`| `String` | 否   | 机构简称                                 |
| `deptType` | `String` | 否   | `company` 公司 / `subsidiary` 子公司 / `dept` 部门 |
| `phone`    | `String` | 否   | 联系电话                                 |
| `fax`      | `String` | 否   | 传真                                     |
| `address`  | `String` | 否   | 地址                                     |
| `remark`   | `String` | 否   | 备注                                     |
| `sort`     | `Int`    | 是   | 同级排序值，越小越靠前                   |
| `createTime` | `Date` | 是   | 创建时间                                 |
| `children` | `List<DeptNode>` | 否 | 下级部门，叶子节点为 `[]`             |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "parentId": 0,
>       "deptName": "总公司",
>       "deptCode": "ROOT",
>       "shortName": "总公司",
>       "deptType": "company",
>       "phone": "010-88886666",
>       "address": "北京市朝阳区建国路 88 号",
>       "remark": "集团总部",
>       "sort": 1,
>       "createTime": "2026-01-01T09:00:00+08:00",
>       "children": [
>         {
>           "id": 2,
>           "parentId": 1,
>           "deptName": "研发中心",
>           "deptCode": "RND",
>           "deptType": "subsidiary",
>           "sort": 1,
>           "createTime": "2026-02-15T10:30:00+08:00",
>           "children": []
>         }
>       ]
>     }
>   ]
> }
> ```

#### 16.1.2 创建部门

> 新建一个部门；`parentId` 缺省或为 `0` 时表示顶级。

- Endpoint : `POST /api/sys-server/dept`

- 请求

`Content-Type: application/json`

| 字段       | 类型     | 必填 | 说明                                            |
| ---------- | -------- | ---- | ----------------------------------------------- |
| `parentId` | `Long`   | 否   | 上级部门 id；`0` 或省略表示顶级，默认 `0`        |
| `deptName` | `String` | 是   | 部门名称                                        |
| `deptCode` | `String` | 是   | 部门编码（全局唯一）                            |
| `shortName`| `String` | 否   | 机构简称                                        |
| `deptType` | `String` | 否   | `company` / `subsidiary` / `dept`               |
| `phone`    | `String` | 否   | 联系电话                                        |
| `fax`      | `String` | 否   | 传真                                            |
| `address`  | `String` | 否   | 地址                                            |
| `remark`   | `String` | 否   | 备注                                            |
| `sort`     | `Int`    | 否   | 同级排序值，默认 `0`                            |

服务端生成字段：`id`、`createTime`。

> 示例
> ```http
> ### 创建部门
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/dept
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "parentId": 2,
>   "deptName": "测试组",
>   "deptCode": "RND_QA",
>   "deptType": "dept",
>   "sort": 4
> }
> ```

- 响应

`data` 为新建部门对象，字段同 [16.1.1](#1611-查询部门树) 的 `Dept`（无 `children`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 8,
>     "parentId": 2,
>     "deptName": "测试组",
>     "deptCode": "RND_QA",
>     "deptType": "dept",
>     "sort": 4,
>     "createTime": "2026-10-27T10:00:00.000Z"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| `DEPT-400`  | 部门名称和部门编码不能为空 |
| `DEPT-400`  | 上级部门不存在             |
| `DEPT-409`  | 部门编码已存在             |

#### 16.1.3 更新部门

> 更新部门基本信息；`id` 与服务端生成的 `createTime` 不可修改。未传的字段保持原值。

- Endpoint : `PUT /api/sys-server/dept/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 部门主键 |

`Content-Type: application/json`，请求体字段同 [16.1.2](#1612-创建部门)（全部可选）。

> 示例
> ```http
> ### 更新部门
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/dept/8
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "deptName": "质量保障组",
>   "sort": 5
> }
> ```

- 响应

`data` 为更新后的部门对象，字段同 [16.1.1](#1611-查询部门树) 的 `Dept`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 8,
>     "parentId": 2,
>     "deptName": "质量保障组",
>     "deptCode": "RND_QA",
>     "deptType": "dept",
>     "sort": 5,
>     "createTime": "2026-10-27T10:00:00.000Z"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                     |
| ----------- | ---------------------------------- |
| `DEPT-404`  | 部门不存在                         |
| `DEPT-409`  | 部门编码已存在                     |
| `DEPT-400`  | 上级部门不存在                     |
| `DEPT-400`  | 上级部门不能是自己或自己的下级     |

#### 16.1.4 删除部门

> 删除部门。存在下级部门、或该部门下仍有用户 / 岗位时禁止删除。

- Endpoint : `DELETE /api/sys-server/dept/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 部门主键 |

> 示例
> ```http
> ### 删除部门
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/dept/8
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的部门对象。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 8,
>     "parentId": 2,
>     "deptName": "质量保障组",
>     "deptCode": "RND_QA",
>     "sort": 5
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`         |
| ----------- | ---------------------- |
| `DEPT-404`  | 部门不存在             |
| `DEPT-409`  | 部门存在下级，无法删除 |
| `DEPT-409`  | 部门下存在用户，无法删除 |
| `DEPT-409`  | 部门下存在岗位，无法删除 |

#### 16.1.5 导出部门

> 把整棵部门树导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。

- Endpoint : `GET /api/sys-server/dept/export`

- 请求

无参数。

> 示例
> ```http
> ### 导出部门
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/dept/export
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                        |
| --------------------- | ------------------------------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`        |
| `Content-Disposition` | `attachment; filename="depts-2026-11-10.xlsx"`                              |

Body 为 xlsx 文件字节流（`Sheet: Depts`，1 行表头 + N 行部门，**按树序排列，父在子前**）。

**导出列**：

| 列           | 类型     | 说明                                |
| ------------ | -------- | ----------------------------------- |
| 上级部门编码 | `String` | 上级部门的 `deptCode`；顶级部门为空 |
| 部门名称     | `String` |                                     |
| 部门编码     | `String` | 全局唯一                            |
| 机构简称     | `String` |                                     |
| 机构类型     | `String` | `公司` / `子公司` / `部门`          |
| 电话         | `String` |                                     |
| 传真         | `String` |                                     |
| 地址         | `String` |                                     |
| 备注         | `String` |                                     |
| 排序         | `Int`    | 同级排序值                          |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `DEPT-500`  | 导出失败       |

#### 16.1.6 下载导入模板

> 下载批量导入部门用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.1.5](#1615-导出部门) 的导出列一致。

- Endpoint : `GET /api/sys-server/dept/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/dept/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                  |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="depts-import-template.xlsx"`  |

Body 为 xlsx 文件字节流（`Sheet: Depts`，1 行表头，无示例数据）。

#### 16.1.7 批量导入部门

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的部门编码会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失、上级部门不存在、文件内部门编码重复等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/dept/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                            |
| ------------------- | --------- | ---- | --------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析       |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的部门（按 `deptCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列           | 类型     | 必填 | 约束                                                                                   |
| ------------ | -------- | ---- | -------------------------------------------------------------------------------------- |
| 上级部门编码 | `String` | 否   | 留空表示顶级；非空时必须是**本批或已存在**部门的 `deptCode`，否则视为行级错误           |
| 部门名称     | `String` | 是   | —                                                                                      |
| 部门编码     | `String` | 是   | 全局唯一；正则 `^[A-Za-z][A-Za-z0-9_]{0,49}$`                                           |
| 机构简称     | `String` | 否   | —                                                                                      |
| 机构类型     | `String` | 否   | `公司` / `子公司` / `部门`（也接受 `company` / `subsidiary` / `dept`）；留空按 `部门` 处理 |
| 电话         | `String` | 否   | —                                                                                      |
| 传真         | `String` | 否   | —                                                                                      |
| 地址         | `String` | 否   | —                                                                                      |
| 备注         | `String` | 否   | —                                                                                      |
| 排序         | `Int`    | 否   | 缺省 `0`                                                                               |

> 上级部门可以是本批里新导入的部门，**行序不限**（父部门写在子部门后面也能落库）；
> 但上级部门不能是自己或自己的下级。

> 示例
> ```http
> ### 批量导入部门
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/dept/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="depts.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功接收并处理 |
| `data`    | `ImportResult` | 是   | 见下表             |

**`ImportResult`**

| 字段          | 类型                   | 必填 | 说明                                                                 |
| ------------- | ---------------------- | ---- | -------------------------------------------------------------------- |
| `imported`    | `Int`                  | 是   | 新建成功的条数                                                       |
| `skipped`     | `Int`                  | 是   | 部门编码已存在且 `overwriteExisting=false`，被跳过的条数             |
| `overwritten` | `Int`                  | 是   | 部门编码已存在且 `overwriteExisting=true`，被覆盖更新的条数          |
| `failed`      | `Array<ImportFailure>` | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数 |

**`ImportFailure`**

| 字段    | 类型     | 必填 | 说明                                        |
| ------- | -------- | ---- | ------------------------------------------- |
| `row`   | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起）     |
| `code`  | `String` | 是   | 该行的业务编码；若该行无值则为 `-`         |
| `reason`| `String` | 是   | 错误原因（多个错误以中文分号分隔）         |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 12,
>     "skipped": 1,
>     "overwritten": 0,
>     "failed": [
>       { "row": 5, "code": "RND_QA", "reason": "上级部门编码不存在：RND_X" },
>       { "row": 8, "code": "-", "reason": "部门名称必填；部门编码必填" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`             | 触发条件                               |
| ----------- | -------------------------- | -------------------------------------- |
| `DEPT-400`  | 请上传 xlsx 文件           | `file` 字段缺失或非 `.xlsx`            |
| `DEPT-400`  | 表头不正确，应为：…         | 文件存在但表头与模板不符，无法继续解析 |

---

### 16.2 职务管理 (`/api/sys-server/position`)

> 职务是**扁平字典**（名称 + 编码 + 等级 + 等级名称 + 描述），职务之间没有上下级。
> `posLevel` 是职务等级，**数字越小等级越高**；列表和下拉都按等级升序排列，同等级按 `id` 升序。
> `posLevelName` 是职务等级的**展示名**（如 `P7` 对应「资深专家」）：多个职务共用同一等级时各存各的名称，
> 按等级汇总展示时取同级中**字典序最大**的那个（见 [16.2.9](#1629-查询所有职务等级)）。
> 「在哪个部门担任什么职务」由 [16.11 岗位管理](#1611-岗位管理-apisystempost) 表达，用户挂的是岗位（见 [16.6](#166-用户-岗位-apisystemuser-post)）。

#### 16.2.1 查询职务列表

> 分页查询职务，支持按名称 / 编码过滤；结果按 `posLevel` 升序返回。

- Endpoint : `GET /api/sys-server/positions`

- 请求

**查询参数**

| 字段               | 类型     | 必填 | 说明                                                        |
| ------------------ | -------- | ---- | ----------------------------------------------------------- |
| `page`             | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1`                              |
| `size`             | `Int`    | 是   | 每页大小，默认 `10`                                          |
| `posName`          | `String` | 否   | 职务名称，模糊匹配                                           |
| `posCode`          | `String` | 否   | 职务编码，模糊匹配                                           |

> 示例
> ```http
> ### 查询职务列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/positions
> ?page=1
> &size=10
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`Position` 字段**：

| 字段               | 类型      | 必填 | 说明                                             |
| ------------------ | --------- | ---- | ------------------------------------------------ |
| `id`               | `Long`    | 是   | 职务主键                                         |
| `posName`          | `String`  | 是   | 职务名称                                         |
| `posCode`          | `String`  | 是   | 职务编码（全局唯一）                             |
| `posLevel`         | `Int`     | 是   | 职务等级，**数字越小等级越高**；未填时为 `100`   |
| `posLevelName`     | `String`  | 否   | 职务等级名称，同一等级取字典序最大值展示；未填时为 `null` |
| `description`      | `String`  | 否   | 职务描述                                         |
| `createTime`       | `Date`    | 是   | 创建时间                                         |

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 2,
>         "posName": "研发总监",
>         "posCode": "RD_DIRECTOR",
>         "posLevel": 10,
>         "posLevelName": "总监级",
>         "description": "负责研发团队与技术创新",
>         "createTime": "2026-02-15T10:30:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

#### 16.2.2 查询全部职务

> 下拉选择用的全量职务，**扁平数组、不分页**（职务本身没有层级），同样按 `posLevel` 升序返回。
> 如果下拉只需要「等级」这一维（例如候选职级），用 [16.2.9](#1629-查询所有职务等级) 更合适。

- Endpoint : `GET /api/sys-server/positions/all`

- 请求

无

> 示例
> ```http
> ### 查询全部职务
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/positions/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为职务数组，字段同 [16.2.1](#1621-查询职务列表) 的 `Position`。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "posName": "总经理",
>       "posCode": "GM",
>       "posLevel": 1
>     }
>   ]
> }
> ```

#### 16.2.3 创建职务

- Endpoint : `POST /api/sys-server/position`

- 请求

`Content-Type: application/json`

| 字段              | 类型      | 必填 | 说明                                                   |
| ----------------- | --------- | ---- | ------------------------------------------------------ |
| `posName`         | `String`  | 是   | 职务名称                                               |
| `posCode`         | `String`  | 是   | 职务编码（全局唯一）                                   |
| `posLevel`        | `Int`     | 否   | 职务等级，数字越小等级越高，取值 `0 ~ 9999`；不传按 `100` |
| `posLevelName`    | `String`  | 否   | 职务等级名称，最长 `50` 字符；不传为 `null`             |
| `description`     | `String`  | 否   | 职务描述                                               |

服务端生成字段：`id`、`createTime`。

> 示例
> ```http
> ### 创建职务
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/position
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "posName": "测试工程师",
>   "posCode": "QA_ENGINEER",
>   "posLevel": 30,
>   "posLevelName": "工程师级",
>   "description": "负责测试用例编写与回归"
> }
> ```

- 响应

`data` 为新建职务对象，字段同 [16.2.1](#1621-查询职务列表) 的 `Position`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 9,
>     "posName": "测试工程师",
>     "posCode": "QA_ENGINEER",
>     "posLevel": 30,
>     "posLevelName": "工程师级",
>     "description": "负责测试用例编写与回归",
>     "createTime": "2026-10-27T10:00:00.000Z"
>   }
> }
> ```

- 失败

| `errorCode`     | `errorMessage`               |
| --------------- | ---------------------------- |
| `POSITION-400`  | 职务名称和职务编码不能为空   |
| `POSITION-400`  | 职务等级需在 0 ~ 9999 之间   |
| `POSITION-400`  | 职务等级名称长度不能超过50个字符 |
| `POSITION-409`  | 职务编码已存在               |

#### 16.2.4 更新职务

> 更新职务基本信息；`id` 与 `createTime` 不可修改。

- Endpoint : `PUT /api/sys-server/position/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 职务主键 |

`Content-Type: application/json`，请求体字段同 [16.2.3](#1623-创建职务)（全部可选）。

> 示例
> ```http
> ### 更新职务
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/position/9
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "posName": "高级测试工程师"
> }
> ```

- 响应

`data` 为更新后的职务对象，字段同 [16.2.1](#1621-查询职务列表) 的 `Position`。

- 失败

| `errorCode`     | `errorMessage`                     |
| --------------- | ---------------------------------- |
| `POSITION-404`  | 职务不存在                         |
| `POSITION-400`  | 职务等级需在 0 ~ 9999 之间         |
| `POSITION-400`  | 职务等级名称长度不能超过50个字符   |
| `POSITION-409`  | 职务编码已存在                     |

#### 16.2.5 删除职务

> 删除职务。**只要还有岗位引用该职务就不能删**（先删岗位或改岗位关联的职务）。

- Endpoint : `DELETE /api/sys-server/position/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 职务主键 |

> 示例
> ```http
> ### 删除职务
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/position/9
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的职务对象。

- 失败

| `errorCode`     | `errorMessage`                 |
| --------------- | ------------------------------ |
| `POSITION-404`  | 职务不存在                     |
| `POSITION-409`  | 职务已被岗位使用，无法删除     |

---

#### 16.2.6 导出职务

> 把全部职务导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。

- Endpoint : `GET /api/sys-server/position/export`

- 请求

无参数。

> 示例
> ```http
> ### 导出职务
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/position/export
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                        |
| --------------------- | ------------------------------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`        |
| `Content-Disposition` | `attachment; filename="positions-2026-11-10.xlsx"`                          |

Body 为 xlsx 文件字节流（`Sheet: Positions`，1 行表头 + N 行职务）。

**导出列**：

| 列           | 类型     | 说明                                             |
| ------------ | -------- | ------------------------------------------------ |
| 职务名称     | `String` |                                                  |
| 职务编码     | `String` | 全局唯一                                         |
| 职务等级     | `Int`    | 数字越小等级越高；导出的行本身按等级升序排列     |
| 职务等级名称 | `String` | 可能为空                                         |
| 描述         | `String` |                                                  |

- 失败

| `errorCode`      | `errorMessage` |
| ---------------- | -------------- |
| `POSITION-500`   | 导出失败       |

#### 16.2.7 下载导入模板

> 下载批量导入职务用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.2.6](#1626-导出职务) 的导出列一致。

- Endpoint : `GET /api/sys-server/position/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/position/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                  |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="positions-import-template.xlsx"`  |

Body 为 xlsx 文件字节流（`Sheet: Positions`，1 行表头，无示例数据）。

#### 16.2.8 批量导入职务

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的职务编码会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/position/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                            |
| ------------------- | --------- | ---- | --------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析       |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的职务（按 `posCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列           | 类型     | 必填 | 约束                                                                                   |
| ------------ | -------- | ---- | -------------------------------------------------------------------------------------- |
| 职务名称     | `String` | 是   | —                                                                                      |
| 职务编码     | `String` | 是   | 全局唯一                                                                                |
| 职务等级     | `Int`    | 否   | `0 ~ 9999` 的整数，数字越小等级越高；留空按 `100` 处理                                 |
| 职务等级名称 | `String` | 否   | 最长 `50` 字符                                                                          |
| 描述         | `String` | 否   | —                                                                                      |

> ⚠️ 模板列由旧版的 4 列扩展为 5 列（新增「职务等级名称」）。表头是**严格校验**的，
> 用旧模板生成的文件会被 `POSITION-400 表头不正确` 拒绝，请重新到 [16.2.7](#1627-下载导入模板) 下载。

> 示例
> ```http
> ### 批量导入职务
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/position/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="positions.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功接收并处理 |
| `data`    | `ImportResult` | 是   | 见下表             |

**`ImportResult`**

| 字段          | 类型                   | 必填 | 说明                                                                 |
| ------------- | ---------------------- | ---- | -------------------------------------------------------------------- |
| `imported`    | `Int`                  | 是   | 新建成功的条数                                                       |
| `skipped`     | `Int`                  | 是   | 职务编码已存在且 `overwriteExisting=false`，被跳过的条数             |
| `overwritten` | `Int`                  | 是   | 职务编码已存在且 `overwriteExisting=true`，被覆盖更新的条数          |
| `failed`      | `Array<ImportFailure>` | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数 |

**`ImportFailure`**

| 字段    | 类型     | 必填 | 说明                                |
| ------- | -------- | ---- | ----------------------------------- |
| `row`   | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起） |
| `code`  | `String` | 是   | 该行的职务编码；若该行无值则为 `-`  |
| `reason`| `String` | 是   | 错误原因（多个错误以中文分号分隔）  |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 8,
>     "skipped": 1,
>     "overwritten": 0,
>     "failed": [
>       { "row": 6, "code": "-", "reason": "职务名称必填；职务编码必填" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode`      | `errorMessage`             | 触发条件                               |
| ---------------- | -------------------------- | -------------------------------------- |
| `POSITION-400`   | 请上传 xlsx 文件           | `file` 字段缺失或非 `.xlsx`            |
| `POSITION-400`   | 表头不正确，应为：…         | 文件存在但表头与模板不符，无法继续解析 |

#### 16.2.9 查询所有职务等级

> 给「等级」下拉用的聚合接口：把所有职务按 `posLevel` 分组，每组取 `MAX(posLevelName)`
> 作为该等级的展示名，返回「等级 + 等级名称」的列表。
>
> 之所以取最大值而不是逐条返回：同一等级下往往有多个职务（如 `P7` 下有「资深后端」「资深前端」），
> 下拉只需要一个标签，约定用**字典序最大**的那个名称代表整个等级，保证同一份数据每次返回都一样。
> 等级下所有职务都没填名称时，`posLevelName` 返回 `null`，前端自行降级展示（如 `职级 20`）。

- Endpoint : `GET /api/sys-server/positions/levels`

- 请求

无参数。

> 示例
> ```http
> ### 查询所有职务等级
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/positions/levels
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`PositionLevel` 字段**：

| 字段           | 类型     | 必填 | 说明                                                       |
| -------------- | -------- | ---- | ---------------------------------------------------------- |
| `posLevel`     | `Int`    | 是   | 职务等级，数字越小等级越高                                 |
| `posLevelName` | `String` | 否   | 该等级的展示名，取同级职务中字典序最大的名称；全为空时为 `null` |

`data` 为数组，**按 `posLevel` 升序**（数字小的在前），不分页。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     { "posLevel": 10, "posLevelName": "总监级" },
>     { "posLevel": 20, "posLevelName": "经理级" },
>     { "posLevel": 100, "posLevelName": null }
>   ]
> }
> ```

- 失败

| `errorCode`      | `errorMessage` |
| ---------------- | -------------- |
| `POSITION-500`   | 查询失败       |

---

### 16.3 用户管理 (`/api/sys-server/user`)

> 用户挂在部门下（`deptId`），并有行政直接上级（`leaderId`）。用户的岗位和角色通过绑定关系单独维护，见 [16.6](#166-用户-岗位-apisystemuser-post) 与 [16.8](#168-用户-额外角色-apisystemuser-extra-role)。

#### 16.3.1 查询用户列表

> 分页查询用户，同时带出该用户的职务与额外角色（冗余字段，仅展示）。

- Endpoint : `GET /api/sys-server/users`

- 请求

**查询参数**

| 字段         | 类型     | 必填 | 说明                                    |
| ------------ | -------- | ---- | --------------------------------------- |
| `page`       | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1`          |
| `size`       | `Int`    | 是   | 每页大小，默认 `10`                      |
| `username`   | `String` | 否   | 用户名，模糊匹配                         |
| `displayName`| `String` | 否   | 姓名，模糊匹配                           |
| `email`      | `String` | 否   | 邮箱，模糊匹配                           |
| `status`     | `Int`    | 否   | `0` 禁用 / `1` 启用                      |
| `deptId`     | `Long`   | 否   | 所属部门 id，**含该部门的下级部门**      |
| `leaderId`   | `Long`   | 否   | 直属上级的用户 id（精确）                |
| `postId`     | `Long`   | 否   | 岗位 id（精确），命中该岗位上**在职**（`status=1`）的用户 |

> 示例
> ```http
> ### 查询用户列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/users
> ?page=1
> &size=10
> &deptId=2
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`User` 字段**：

| 字段            | 类型       | 必填 | 说明                                       |
| --------------- | ---------- | ---- | ------------------------------------------ |
| `id`            | `Long`     | 是   | 用户主键                                   |
| `username`      | `String`   | 是   | 登录用户名（全局唯一）                     |
| `displayName`   | `String`   | 是   | 姓名                                       |
| `email`         | `String`   | 否   | 邮箱                                       |
| `deptId`        | `Long`     | 否   | 人事主编制部门 id                          |
| `leaderId`      | `Long`     | 否   | 行政直接上级的用户 id                      |
| `status`        | `Int`      | 是   | `0` 禁用 / `1` 启用                       |
| `createTime`    | `Date`     | 是   | 创建时间                                   |
| `deptName`      | `String`   | 是   | 所属部门名称（冗余字段，仅展示）           |
| `leaderName`    | `String`   | 是   | 直属上级姓名（冗余字段，仅展示）           |
| `postIds`       | `List<Long>` | 是 | 在职岗位 id 列表（冗余字段，仅展示）       |
| `postNames`     | `String`   | 是   | 在职岗位名称，顿号分隔（冗余字段，仅展示） |
| `extraRoleNames`| `String`   | 是   | 额外角色名称，顿号分隔（冗余字段，仅展示） |

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 2,
>         "username": "zhangsan",
>         "displayName": "张三",
>         "email": "zhangsan@tjava.local",
>         "deptId": 2,
>         "leaderId": 1,
>         "status": 1,
>         "createTime": "2026-02-15T10:30:00+08:00",
>         "deptName": "研发中心",
>         "leaderName": "系统管理员",
>         "postIds": [7],
>         "postNames": "研发中心-研发总监",
>         "extraRoleNames": "访客"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

#### 16.3.2 查询全部用户

> 下拉选择用的全量用户，**扁平数组、不分页**。注意：本接口返回的是**原始字段**，不含 [16.3.1](#1631-查询用户列表) 中的冗余展示字段。

- Endpoint : `GET /api/sys-server/users/all`

- 请求

无

> 示例
> ```http
> ### 查询全部用户
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/users/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为用户数组。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "username": "admin",
>       "displayName": "系统管理员",
>       "email": "admin@tjava.local",
>       "deptId": 1,
>       "leaderId": null,
>       "status": 1,
>       "createTime": "2026-01-01T09:00:00+08:00"
>     }
>   ]
> }
> ```

#### 16.3.3 查询用户详情

- Endpoint : `GET /api/sys-server/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

> 示例
> ```http
> ### 查询用户详情
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/user/1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为用户对象，字段同 [16.3.1](#1631-查询用户列表) 的 `User`。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `USER-404`  | 用户不存在     |

#### 16.3.4 创建用户

- Endpoint : `POST /api/sys-server/user`

- 请求

`Content-Type: application/json`

| 字段         | 类型     | 必填 | 说明                             |
| ------------ | -------- | ---- | -------------------------------- |
| `username`   | `String` | 是   | 登录用户名（全局唯一）           |
| `displayName`| `String` | 是   | 姓名                             |
| `email`      | `String` | 否   | 邮箱                             |
| `deptId`     | `Long`   | 是   | 所属部门 id，必须存在（用户和岗位都只能挂在部门下） |
| `leaderId`   | `Long`   | 否   | 直属上级的用户 id，必须存在      |
| `status`     | `Int`    | 否   | `0` 禁用 / `1` 启用，默认 `1`   |

服务端生成字段：`id`、`createTime`。

> 示例
> ```http
> ### 创建用户
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/user
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "username": "wangwu",
>   "displayName": "王五",
>   "email": "wangwu@tjava.local",
>   "deptId": 2,
>   "leaderId": 1,
>   "status": 1
> }
> ```

- 响应

`data` 为新建用户对象，字段同 [16.3.1](#1631-查询用户列表) 的 `User`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 6,
>     "username": "wangwu",
>     "displayName": "王五",
>     "email": "wangwu@tjava.local",
>     "deptId": 2,
>     "leaderId": 1,
>     "status": 1,
>     "createTime": "2026-10-27T10:00:00.000Z"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`         |
| ----------- | ---------------------- |
| `USER-400`  | 用户名和姓名不能为空   |
| `USER-400`  | 邮箱不能为空           |
| `USER-400`  | 所属部门不能为空       |
| `USER-400`  | 所属部门不存在         |
| `USER-400`  | 直属上级不存在         |
| `USER-409`  | 用户名已存在           |

#### 16.3.5 更新用户

> 更新用户基本信息；`id` 与 `createTime` 不可修改。

- Endpoint : `PUT /api/sys-server/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

`Content-Type: application/json`，请求体字段同 [16.3.4](#1634-创建用户)（全部可选）。`leaderId` 传 `null` 表示清空；`deptId` **不能清空**，传了就必须是存在的部门。

> 示例
> ```http
> ### 更新用户
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/user/6
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "displayName": "王五丰",
>   "status": 0
> }
> ```

- 响应

`data` 为更新后的用户对象，字段同 [16.3.1](#1631-查询用户列表) 的 `User`。

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| `USER-404`  | 用户不存在         |
| `USER-409`  | 用户名已存在       |
| `USER-400`  | 所属部门不能为空   |
| `USER-400`  | 所属部门不存在     |
| `USER-400`  | 直属上级不存在     |
| `USER-400`  | 直属上级不能是自己 |

#### 16.3.6 删除用户

> 删除用户，并**级联清理**该用户的岗位绑定（`user_post`）与额外角色绑定（`user_extra_role`）。该用户是其他用户的直属上级时禁止删除。

- Endpoint : `DELETE /api/sys-server/user/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

> 示例
> ```http
> ### 删除用户
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/user/6
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的用户对象。

- 失败

| `errorCode` | `errorMessage`                         |
| ----------- | -------------------------------------- |
| `USER-404`  | 用户不存在                             |
| `USER-409`  | 该用户是其他用户的直属上级，无法删除   |

#### 16.3.7 重置密码

> 管理员重置指定用户的登录密码。**前端只负责调接口**，不展示、不回填新密码。
>
> 前端入口：用户列表「操作 → 更多 → 重置密码」，点击后先弹气泡确认框（`Popconfirm`）确认，确认后才调本接口。
>
> 请求体为空：密码由服务端生成并落库，`data.password` 回传生成的新密码（真实后端一般改成走邮件/短信下发，不在响应里明文返回）。
>
> mock 不落库（新版用户表没有密码列），只回传一个随机密码。

- Endpoint : `PUT /api/sys-server/user/:id/password`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 用户主键 |

无请求体。

> 示例
> ```http
> ### 重置密码
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/user/1/password
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| 字段                | 类型     | 必填 | 说明                             |
| ------------------- | -------- | ---- | -------------------------------- |
| `success`           | `Boolean`| 是   | 是否成功                         |
| `data.id`           | `Long`   | 是   | 用户主键                         |
| `data.username`     | `String` | 是   | 用户名                           |
| `data.password`     | `String` | 是   | 新密码（仅 mock 回传，真实后端可不返回） |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 1,
>     "username": "admin",
>     "password": "aT7kQ2mX9p"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `USER-404`  | 用户不存在     |

---

#### 16.3.8 导出用户

> 把全部用户导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。

- Endpoint : `GET /api/sys-server/user/export`

- 请求

无参数。

> 示例
> ```http
> ### 导出用户
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/user/export
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                        |
| --------------------- | ------------------------------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`        |
| `Content-Disposition` | `attachment; filename="users-2026-11-10.xlsx"`                             |

Body 为 xlsx 文件字节流（`Sheet: Users`，1 行表头 + N 行用户）。

**导出列**：

| 列             | 类型     | 说明                                              |
| -------------- | -------- | ------------------------------------------------- |
| 用户名         | `String` | 全局唯一                                          |
| 姓名           | `String` |                                                   |
| 邮箱           | `String` |                                                   |
| 所属部门编码   | `String` | 所属部门的 `deptCode`；没有部门时为空            |
| 岗位编码       | `String` | 在职岗位的 `postCode`，多个以半角逗号分隔；没有岗位时为空 |
| 直属上级用户名 | `String` | 直属上级的 `username`；没有上级时为空            |
| 状态           | `String` | `启用` / `禁用`                                   |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `USER-500`  | 导出失败       |

#### 16.3.9 下载导入模板

> 下载批量导入用户用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.3.8](#1638-导出用户) 的导出列一致。

- Endpoint : `GET /api/sys-server/user/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/user/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                  |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="users-import-template.xlsx"`  |

Body 为 xlsx 文件字节流（`Sheet: Users`，1 行表头，无示例数据）。

#### 16.3.10 批量导入用户

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的用户名会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失、邮箱格式错误、部门编码缺失或所属部门不存在、岗位编码不存在等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/user/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                            |
| ------------------- | --------- | ---- | --------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析       |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的用户（按 `username` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列             | 类型     | 必填 | 约束                                                                                  |
| -------------- | -------- | ---- | ------------------------------------------------------------------------------------- |
| 用户名         | `String` | 是   | 全局唯一                                                                               |
| 姓名           | `String` | 是   | —                                                                                     |
| 邮箱           | `String` | 是   | 需符合邮箱格式                                                                          |
| 所属部门编码   | `String` | 是   | 必须是**已存在**部门的 `deptCode`（用户只能挂在部门下，不能留空）                       |
| 岗位编码       | `String` | 否   | 可填多个，**半角逗号分隔**（全角逗号 / 分号 / 顿号也认）；每个都必须是**已存在**岗位的 `postCode`，有一个不存在则该行失败 |
| 直属上级用户名 | `String` | 否   | 留空表示没有上级；非空时必须是**本批或已存在**用户的 `username`，且不能是自己           |
| 状态           | `String` | 否   | `启用` / `禁用`（也接受 `enabled` / `disabled` / `1` / `0`）；留空按 `启用` 处理        |

> 直属上级可以是本批里新导入的用户，**行序不限**（上级写在下级后面也能落库）。

> 岗位列**填了就按文件绑定**：文件里没有的旧岗位标为「离任」（保留任职历史），重新出现的岗位恢复在职；
> **留空表示不修改**该用户现有岗位，不会把人已有的岗位清掉。

> 示例
> ```http
> ### 批量导入用户
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/user/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="users.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功接收并处理 |
| `data`    | `ImportResult` | 是   | 见下表             |

**`ImportResult`**

| 字段          | 类型                   | 必填 | 说明                                                                 |
| ------------- | ---------------------- | ---- | -------------------------------------------------------------------- |
| `imported`    | `Int`                  | 是   | 新建成功的条数                                                       |
| `skipped`     | `Int`                  | 是   | 用户名已存在且 `overwriteExisting=false`，被跳过的条数              |
| `overwritten` | `Int`                  | 是   | 用户名已存在且 `overwriteExisting=true`，被覆盖更新的条数           |
| `failed`      | `Array<ImportFailure>` | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数 |

**`ImportFailure`**

| 字段    | 类型     | 必填 | 说明                                |
| ------- | -------- | ---- | ----------------------------------- |
| `row`   | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起） |
| `code`  | `String` | 是   | 该行的用户名；若该行无值则为 `-`   |
| `reason`| `String` | 是   | 错误原因（多个错误以中文分号分隔）  |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 20,
>     "skipped": 2,
>     "overwritten": 0,
>     "failed": [
>       { "row": 3, "code": "zhangsan", "reason": "邮箱格式不正确" },
>       { "row": 9, "code": "-", "reason": "用户名必填；姓名必填" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`             | 触发条件                               |
| ----------- | -------------------------- | -------------------------------------- |
| `USER-400`  | 请上传 xlsx 文件           | `file` 字段缺失或非 `.xlsx`            |
| `USER-400`  | 表头不正确，应为：…         | 文件存在但表头与模板不符，无法继续解析 |

---

### 16.4 角色管理 (`/api/sys-server/role`)

> 角色是权限的载体。角色的权限通过绑定关系维护，见 [16.9](#169-角色-权限-apisystemrole-perm)。

#### 16.4.1 查询角色列表

> 分页查询角色，并带出该角色已分配的权限数。

- Endpoint : `GET /api/sys-server/roles`

- 请求

**查询参数**

| 字段      | 类型     | 必填 | 说明                        |
| --------- | -------- | ---- | --------------------------- |
| `page`    | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1` |
| `size`    | `Int`    | 是   | 每页大小，默认 `10`          |
| `roleName`| `String` | 否   | 角色名称，模糊匹配           |
| `roleCode`| `String` | 否   | 角色编码，模糊匹配           |

> 示例
> ```http
> ### 查询角色列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/roles
> ?page=1
> &size=10
> &roleName=研发
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`Role` 字段**：

| 字段       | 类型     | 必填 | 说明                                 |
| ---------- | -------- | ---- | ------------------------------------ |
| `id`       | `Long`   | 是   | 角色主键                             |
| `roleName` | `String` | 是   | 角色名称                             |
| `roleCode` | `String` | 是   | 角色编码（全局唯一）                 |
| `remark`   | `String` | 否   | 备注                                 |
| `permCount`| `Int`    | 是   | 已分配权限数（冗余字段，仅展示）     |

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 2,
>         "roleName": "研发负责人",
>         "roleCode": "rd_lead",
>         "remark": "研发部门负责人，拥有研发相关全部权限",
>         "permCount": 4
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

#### 16.4.2 查询全部角色

> 下拉选择用的全量角色，**扁平数组、不分页**，不含 `permCount`。

- Endpoint : `GET /api/sys-server/roles/all`

- 请求

无

> 示例
> ```http
> ### 查询全部角色
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/roles/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为角色数组。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "roleName": "超级管理员",
>       "roleCode": "super_admin",
>       "remark": "拥有系统全部权限"
>     }
>   ]
> }
> ```

#### 16.4.3 创建角色

- Endpoint : `POST /api/sys-server/role`

- 请求

`Content-Type: application/json`

| 字段      | 类型     | 必填 | 说明                 |
| --------- | -------- | ---- | -------------------- |
| `roleName`| `String` | 是   | 角色名称             |
| `roleCode`| `String` | 是   | 角色编码（全局唯一） |
| `remark`  | `String` | 否   | 备注                 |

服务端生成字段：`id`。

> 示例
> ```http
> ### 创建角色
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/role
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "roleName": "测试工程师",
>   "roleCode": "qa_engineer",
>   "remark": "测试相关权限"
> }
> ```

- 响应

`data` 为新建角色对象，字段同 [16.4.1](#1641-查询角色列表) 的 `Role`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 6,
>     "roleName": "测试工程师",
>     "roleCode": "qa_engineer",
>     "remark": "测试相关权限"
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| `ROLE-400`  | 角色名称和角色编码不能为空 |
| `ROLE-409`  | 角色编码已存在             |

#### 16.4.4 更新角色

- Endpoint : `PUT /api/sys-server/role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 角色主键 |

`Content-Type: application/json`，请求体字段同 [16.4.3](#1643-创建角色)（全部可选）。

> 示例
> ```http
> ### 更新角色
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/role/6
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "remark": "测试团队成员"
> }
> ```

- 响应

`data` 为更新后的角色对象。

- 失败

| `errorCode` | `errorMessage`     |
| ----------- | ------------------ |
| `ROLE-404`  | 角色不存在         |
| `ROLE-409`  | 角色编码已存在     |

#### 16.4.5 删除角色

> 删除角色。已绑定职务或已分配权限时禁止删除。

- Endpoint : `DELETE /api/sys-server/role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 角色主键 |

> 示例
> ```http
> ### 删除角色
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/role/6
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的角色对象。

- 失败

| `errorCode` | `errorMessage`             |
| ----------- | -------------------------- |
| `ROLE-404`  | 角色不存在                 |
| `ROLE-409`  | 角色已绑定职务，无法删除   |
| `ROLE-409`  | 角色已分配权限，无法删除   |

---

### 16.5 权限管理 (`/api/sys-server/permission`)

> 权限是一棵树（`parentId` 自引用，`null` 表示顶级），三种类型：
>
> | `permType` | 含义     | 关键字段                                     |
> | ---------- | -------- | -------------------------------------------- |
> | `menu`     | 菜单     | `icon` 图标名、`component` 组件路径、`path` 路由路径 |
> | `api`      | 接口     | `httpMethod` 请求方法、`path` 接口路径       |
> | `button`   | 按钮     | 挂在所属菜单下，无独立路径                   |
>
> `menu` 类型的一级节点即「系统菜单」，对应前端 `config/routes.ts` 里的路由。

#### 16.5.1 查询权限列表

> 分页查询权限，结果按 `sort` 再 `id` 升序排列。传 `permType=api` 可取接口权限。

- Endpoint : `GET /api/sys-server/permissions`

- 请求

**查询参数**

| 字段      | 类型     | 必填 | 说明                                    |
| --------- | -------- | ---- | --------------------------------------- |
| `page`    | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1`          |
| `size`    | `Int`    | 是   | 每页大小，默认 `10`                      |
| `permName`| `String` | 否   | 权限名称，模糊匹配                       |
| `permCode`| `String` | 否   | 权限标识，模糊匹配                       |
| `permType`| `String` | 否   | `menu` / `api` / `button`（精确）        |

> 示例
> ```http
> ### 查询权限列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/permissions
> ?page=1
> &size=10
> &permType=api
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`Permission` 字段**：

| 字段         | 类型     | 必填 | 说明                                         |
| ------------ | -------- | ---- | -------------------------------------------- |
| `id`         | `Long`   | 是   | 权限主键                                     |
| `parentId`   | `Long`   | 否   | 父级权限 id，`null` 表示顶级                 |
| `permCode`   | `String` | 是   | 权限标识（全局唯一）                         |
| `permName`   | `String` | 是   | 权限名称                                     |
| `permType`   | `String` | 是   | `menu` 菜单 / `api` 接口 / `button` 按钮    |
| `icon`       | `String` | 否   | 菜单图标（`@ant-design/icons` 导出名）      |
| `component`  | `String` | 否   | 组件路径                                     |
| `path`       | `String` | 否   | 路由路径（menu）或接口路径（api）            |
| `httpMethod` | `String` | 否   | 请求方法（仅 `api` 类型有意义）              |
| `isPlatformOnly` | `Int` | 否  | 是否只能平台使用：`1` 是 / `0` 否，默认 `1` |
| `sort`       | `Int`    | 是   | 排序值，越小越靠前                           |

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 13,
>         "parentId": null,
>         "permCode": "system:menu:view",
>         "permName": "系统管理",
>         "permType": "menu",
>         "icon": "SettingOutlined",
>         "component": "layouts/default/index",
>         "path": "/system",
>         "sort": 3
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

> **注意**：列表返回的是**扁平数组**，树由前端按 `parentId` 拼装。

#### 16.5.2 查询全部权限

> 下拉选择 / 授权树用的全量权限，**扁平数组、不分页**，按 `sort` 再 `id` 升序。

- Endpoint : `GET /api/sys-server/permissions/all`

- 请求

无

> 示例
> ```http
> ### 查询全部权限
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/permissions/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为权限数组，字段同 [16.5.1](#1651-查询权限列表) 的 `Permission`。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 13,
>       "parentId": null,
>       "permCode": "system:menu:view",
>       "permName": "系统管理",
>       "permType": "menu",
>       "icon": "SettingOutlined",
>       "component": "layouts/default/index",
>       "path": "/system",
>       "sort": 3
>     }
>   ]
> }
> ```

#### 16.5.3 查询权限详情

- Endpoint : `GET /api/sys-server/permission/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 权限主键 |

> 示例
> ```http
> ### 查询权限详情
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/permission/13
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为权限对象，字段同 [16.5.1](#1651-查询权限列表) 的 `Permission`。

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `PERM-404`  | 权限不存在     |

#### 16.5.4 创建权限

- Endpoint : `POST /api/sys-server/permission`

- 请求

`Content-Type: application/json`

| 字段         | 类型     | 必填 | 说明                                      |
| ------------ | -------- | ---- | ----------------------------------------- |
| `permCode`   | `String` | 是   | 权限标识（全局唯一）                      |
| `permName`   | `String` | 是   | 权限名称                                  |
| `permType`   | `String` | 是   | `menu` / `api` / `button`                 |
| `parentId`   | `Long`   | 否   | 父级权限 id，`null` / 省略表示顶级         |
| `icon`       | `String` | 否   | 菜单图标（`@ant-design/icons` 导出名）   |
| `component`  | `String` | 否   | 组件路径                                  |
| `path`       | `String` | 否   | 路由路径（menu）或接口路径（api）         |
| `httpMethod` | `String` | 否   | 请求方法（仅 `api` 类型有意义）           |
| `isPlatformOnly` | `Int` | 否  | 是否只能平台使用：`1` 是 / `0` 否，默认 `1` |
| `sort`       | `Int`    | 否   | 排序值，默认 `0`                          |

服务端生成字段：`id`。

> `isPlatformOnly`（表字段 `is_platform_only`）缺省为 `1`（表字段默认值）。能不能改由当前登录用户的租户决定：只有平台用户（`tenantId = 1`）能改；租户用户新建时固定传 `0`（否），编辑时该字段只读，服务端应忽略请求里带的值、保持库中原值不变。服务端应做同样的校验，不要只依赖前端。

> 示例
> ```http
> ### 创建权限
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/permission
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "parentId": 13,
>   "permCode": "user:button:import",
>   "permName": "导入用户",
>   "permType": "button",
>   "sort": 13
> }
> ```

- 响应

`data` 为新建权限对象，字段同 [16.5.1](#1651-查询权限列表) 的 `Permission`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 16,
>     "parentId": 13,
>     "permCode": "user:button:import",
>     "permName": "导入用户",
>     "permType": "button",
>     "sort": 13
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                     |
| ----------- | ---------------------------------- |
| `PERM-400`  | 权限标识、权限名称和权限类型不能为空 |
| `PERM-400`  | 上级权限不存在                     |
| `PERM-409`  | 权限标识已存在                     |

#### 16.5.5 更新权限

> 更新权限基本信息；`id` 不可修改。**只覆盖请求体里真正带上的字段**，未传的字段保持原值。

- Endpoint : `PUT /api/sys-server/permission/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 权限主键 |

`Content-Type: application/json`，请求体字段同 [16.5.4](#1654-创建权限)（全部可选）。`parentId` 传 `null` 表示提到顶级。

> `isPlatformOnly` 同样受租户约束：租户用户（`tenantId ≠ 1`）编辑时该字段只读，服务端应忽略请求里带的值、保持库中原值不变。

> 示例
> ```http
> ### 更新权限
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/permission/16
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "permName": "批量导入用户",
>   "sort": 14
> }
> ```

- 响应

`data` 为更新后的权限对象。

- 失败

| `errorCode` | `errorMessage`                     |
| ----------- | ---------------------------------- |
| `PERM-404`  | 权限不存在                         |
| `PERM-409`  | 权限标识已存在                     |
| `PERM-400`  | 上级权限不存在                     |
| `PERM-400`  | 上级权限不能是自己或自己的下级     |

#### 16.5.6 删除权限

> 删除权限，支持**单个 / 批量**。存在下级权限或已分配给角色时默认拒绝删除，
> 用 `cascade`（级联删除下级权限）、`unbindRoles`（解除角色关联）两个开关放开。
>
> 整个请求**全有或全无**：只要有一个 id 不存在、或有权限不满足条件，就一条都不删。

- Endpoint : `DELETE /api/sys-server/permission`

- 请求

`Content-Type: application/json`

| 字段          | 类型      | 必填 | 默认值  | 说明                                   |
| ------------- | --------- | ---- | ------- | -------------------------------------- |
| `ids`         | `Long[]`  | 是   | —       | 要删除的权限 id 列表                   |
| `cascade`     | `Boolean` | 否   | `false` | 是否级联删除这些权限的所有下级权限     |
| `unbindRoles` | `Boolean` | 否   | `false` | 是否解除这些权限与角色的关联关系       |

> 示例
> ```http
> ### 批量删除权限
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/permission
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "ids": [16, 17, 18],
>   "cascade": true,
>   "unbindRoles": true
> }
> ```

- 响应

`data` 为本次删除的结果汇总。

| 字段             | 类型     | 必填 | 说明                                         |
| ---------------- | -------- | ---- | -------------------------------------------- |
| `data.requested` | `Int`    | 是   | 请求传入的权限 id 数                        |
| `data.deleted`   | `Int`    | 是   | 实际删除的权限数（开了级联时大于 requested） |
| `data.ids`       | `Long[]` | 是   | 实际被删除的权限 id 列表                    |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "requested": 3,
>     "deleted": 5,
>     "ids": [16, 17, 18, 19, 20]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                 |
| ----------- | ------------------------------ |
| `PERM-400`  | 请至少选择一个权限             |
| `PERM-404`  | 权限不存在                     |
| `PERM-409`  | 存在下级权限，无法删除         |
| `PERM-409`  | 权限已分配给角色，无法删除     |

> **边界说明**
>
> - `cascade=false` 时，待删权限的下级**也在待删集合里**就不算「存在下级权限」；
>   例：同时删除父权限和它的子权限，不用开 `cascade`。
> - `unbindRoles=false` 时，只要待删权限被任意角色引用就拒绝删除，与 `cascade` 无关。

#### 16.5.7 查询当前用户菜单树

> 侧边栏菜单的数据源。返回 `permType = menu` 的权限，按 `parentId` 组装成树，`sort` 越小越靠前。
>
> **真实后端在这里按登录用户的权限过滤**，只返回他有权看到的菜单；mock 返回全部菜单。

- Endpoint : `GET /api/sys-server/menus`

- 请求

无

> 示例
> ```http
> ### 查询当前用户菜单树
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/menus
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为菜单树根节点数组，节点字段同 [16.5.1](#1651-查询权限列表) 的 `Permission`，新增 `children: List<PermissionNode>` 嵌套字段。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 13,
>       "parentId": null,
>       "permCode": "system:menu:view",
>       "permName": "系统管理",
>       "permType": "menu",
>       "icon": "SettingOutlined",
>       "component": "layouts/default/index",
>       "path": "/system",
>       "sort": 3,
>       "children": [
>         {
>           "id": 7,
>           "parentId": 13,
>           "permCode": "dept:menu:view",
>           "permName": "部门管理",
>           "permType": "menu",
>           "icon": "ApartmentOutlined",
>           "component": "./system/dept",
>           "path": "/system/dept",
>           "sort": 1,
>           "children": []
>         }
>       ]
>     }
>   ]
> }
> ```

---

#### 16.5.8 导出菜单

> 把菜单 / 按钮 / 接口权限导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。

- Endpoint : `GET /api/sys-server/permission/export`

- 请求

**Query 参数**

| 字段       | 类型   | 必填 | 说明                                     |
| ---------- | ------ | ---- | ---------------------------------------- |
| `clientId` | `Long` | 否   | 只导出该客户端（`sys_oauth_client.id`）下的权限；缺省导出全部 |

> 示例
> ```http
> ### 导出菜单
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/permission/export?clientId=3
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                        |
| --------------------- | ------------------------------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`        |
| `Content-Disposition` | `attachment; filename="permissions-2026-11-10.xlsx"`                       |

Body 为 xlsx 文件字节流（`Sheet: Permissions`，1 行表头 + N 行权限，**按树序排列，父在前**）。

**导出列**：

| 列           | 类型     | 说明                                              |
| ------------ | -------- | ------------------------------------------------- |
| 上级权限标识 | `String` | 上级权限的 `permCode`；顶级权限为空              |
| 权限名称     | `String` |                                                   |
| 权限标识     | `String` | 同一客户端下唯一                                  |
| 权限类型     | `String` | `菜单` / `按钮` / `接口`                          |
| 所属客户端   | `String` | 客户端 ID 字符串，如 `admin-console`              |
| 图标         | `String` | 菜单图标（`@ant-design/icons` 导出名）           |
| 组件         | `String` | 组件路径                                          |
| 路径         | `String` | 菜单路由路径 / 接口路径                           |
| 请求方法     | `String` | 仅接口类型有值，如 `GET`                          |
| 排序         | `Int`    | 同级排序值                                        |

- 失败

| `errorCode` | `errorMessage` |
| ----------- | -------------- |
| `PERM-500`  | 导出失败       |

#### 16.5.9 下载导入模板

> 下载批量导入菜单用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.5.8](#1658-导出菜单) 的导出列一致。

- Endpoint : `GET /api/sys-server/permission/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/permission/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                  |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="permissions-import-template.xlsx"`  |

Body 为 xlsx 文件字节流（`Sheet: Permissions`，1 行表头，无示例数据）。

#### 16.5.10 批量导入菜单

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的权限标识会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失、客户端不存在、上级权限不存在或不是菜单等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/permission/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                            |
| ------------------- | --------- | ---- | --------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析       |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的权限（按 `clientId + permCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列           | 类型     | 必填 | 约束                                                                                       |
| ------------ | -------- | ---- | ------------------------------------------------------------------------------------------ |
| 上级权限标识 | `String` | 否   | 留空表示顶级；非空时必须是**本批或已存在**权限的 `permCode`，且必须是**同一客户端下的菜单**  |
| 权限名称     | `String` | 是   | —                                                                                          |
| 权限标识     | `String` | 是   | 同一客户端下唯一                                                                            |
| 权限类型     | `String` | 是   | `菜单` / `按钮` / `接口`（也接受 `menu` / `button` / `api`）                                |
| 所属客户端   | `String` | 是   | 客户端 ID 字符串（`sys_oauth_client.client_id`），必须已存在                                  |
| 图标         | `String` | 否   | —                                                                                          |
| 组件         | `String` | 否   | —                                                                                          |
| 路径         | `String` | 否   | —                                                                                          |
| 请求方法     | `String` | 否   | 仅接口类型有值                                                                              |
| 排序         | `Int`    | 否   | 缺省 `0`                                                                                   |

> 上级权限可以是本批里新导入的菜单，**行序不限**（父菜单写在子菜单后面也能落库）；
> 但上级权限不能是自己或自己的下级。

> 示例
> ```http
> ### 批量导入菜单
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/permission/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="permissions.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功接收并处理 |
| `data`    | `ImportResult` | 是   | 见下表             |

**`ImportResult`**

| 字段          | 类型                   | 必填 | 说明                                                                 |
| ------------- | ---------------------- | ---- | -------------------------------------------------------------------- |
| `imported`    | `Int`                  | 是   | 新建成功的条数                                                       |
| `skipped`     | `Int`                  | 是   | 权限标识已存在且 `overwriteExisting=false`，被跳过的条数            |
| `overwritten` | `Int`                  | 是   | 权限标识已存在且 `overwriteExisting=true`，被覆盖更新的条数         |
| `failed`      | `Array<ImportFailure>` | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数 |

**`ImportFailure`**

| 字段    | 类型     | 必填 | 说明                                |
| ------- | -------- | ---- | ----------------------------------- |
| `row`   | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起） |
| `code`  | `String` | 是   | 该行的权限标识；若该行无值则为 `-`  |
| `reason`| `String` | 是   | 错误原因（多个错误以中文分号分隔）  |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 15,
>     "skipped": 0,
>     "overwritten": 0,
>     "failed": [
>       { "row": 7, "code": "user:btn:import", "reason": "上级权限必须是菜单：user:menu:view" },
>       { "row": 11, "code": "-", "reason": "所属客户端不存在：sys-server" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`             | 触发条件                               |
| ----------- | -------------------------- | -------------------------------------- |
| `PERM-400`  | 请上传 xlsx 文件           | `file` 字段缺失或非 `.xlsx`            |
| `PERM-400`  | 表头不正确，应为：…         | 文件存在但表头与模板不符，无法继续解析 |

---

### 16.6 用户-岗位 (`/api/sys-server/user-post`)

> 用户的任职记录。**一个用户可以同时持有多个岗位（多岗）**，每条记录带独立的在职状态与起止时间。
>
> 用户只能挂到**有部门的岗位**上：分配前会校验用户已归属部门（`user.deptId` 不为空）。
> 用户的角色由**岗位**带出来（[16.7](#167-岗位-角色-apisystempost-role)），也可以额外直授（[16.8](#168-用户-额外角色-apisystemuser-extra-role)）。

#### 16.6.1 查询用户岗位

> 按用户 id 查询其全部任职记录（含已离任的）。

- Endpoint : `GET /api/sys-server/user-posts`

- 请求

**查询参数**

| 字段    | 类型   | 必填 | 说明     |
| ------- | ------ | ---- | -------- |
| `userId`| `Long` | 是   | 用户主键 |

> 示例
> ```http
> ### 查询用户岗位
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/user-posts
> ?userId=2
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`UserPost` 字段**：

| 字段         | 类型     | 必填 | 说明                                     |
| ------------ | -------- | ---- | ---------------------------------------- |
| `id`         | `Long`   | 是   | 任职记录主键                             |
| `userId`     | `Long`   | 是   | 用户 id                                  |
| `postId`     | `Long`   | 是   | 岗位 id                                  |
| `postName`   | `String` | 是   | 岗位名称（冗余字段，仅展示）             |
| `postCode`   | `String` | 是   | 岗位编码（冗余字段，仅展示）             |
| `deptId`     | `Long`   | 是   | 岗位所属部门 id（冗余字段，仅展示）      |
| `deptName`   | `String` | 是   | 岗位所属部门名称（冗余字段，仅展示）     |
| `positionId` | `Long`   | 是   | 岗位关联的职务 id（冗余字段，仅展示）    |
| `posName`    | `String` | 是   | 岗位关联的职务名称（冗余字段，仅展示）   |
| `startAt`    | `Date`   | 是   | 任职开始时间                             |
| `endAt`      | `Date`   | 否   | 离任时间，`null` 表示在职                |
| `status`     | `Int`    | 是   | `1` 在职 / `0` 离任                      |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 2,
>       "userId": 2,
>       "postId": 7,
>       "postName": "研发中心-研发总监",
>       "postCode": "RD_CENTER_DIRECTOR",
>       "deptId": 12,
>       "deptName": "研发中心",
>       "positionId": 2,
>       "posName": "研发总监",
>       "startAt": "2026-02-15T10:30:00+08:00",
>       "endAt": null,
>       "status": 1
>     }
>   ]
> }
> ```

#### 16.6.2 分配岗位

> 给用户新增一条任职记录。同一用户 + 同一岗位只能有一条记录。

- Endpoint : `POST /api/sys-server/user-post`

- 请求

`Content-Type: application/json`

| 字段        | 类型     | 必填 | 说明                                |
| ----------- | -------- | ---- | ----------------------------------- |
| `userId`    | `Long`   | 是   | 用户 id，必须存在且已归属部门       |
| `postId`    | `Long`   | 是   | 岗位 id，必须存在                   |
| `startAt`   | `Date`   | 否   | 任职开始时间，默认当前时间          |
| `endAt`     | `Date`   | 否   | 离任时间，`null` / 省略表示在职    |
| `status`    | `Int`    | 否   | `1` 在职 / `0` 离任，默认 `1`      |

服务端生成字段：`id`。落库后同步刷新用户冗余列 `post_ids`。

> 示例
> ```http
> ### 分配岗位
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/user-post
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "userId": 2,
>   "postId": 7,
>   "startAt": "2026-10-01T09:00:00+08:00"
> }
> ```

- 响应

`data` 为新建的任职记录，字段同 [16.6.1](#1661-查询用户岗位) 的 `UserPost`。

- 失败

| `errorCode`       | `errorMessage`               |
| ----------------- | ---------------------------- |
| `USER-POST-400`   | 用户不存在                   |
| `USER-POST-400`   | 用户未归属部门，不能分配岗位 |
| `USER-POST-400`   | 岗位不存在                   |
| `USER-POST-409`   | 该用户已分配此岗位           |

#### 16.6.3 更新任职记录

> 调整任职状态 / 起止时间等。未传的字段保持原值。

- Endpoint : `PUT /api/sys-server/user-post/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明             |
| ---- | ------ | ---- | ---------------- |
| `id` | `Long` | 是   | 任职记录主键     |

`Content-Type: application/json`

| 字段     | 类型   | 必填 | 说明                                                   |
| -------- | ------ | ---- | ------------------------------------------------------ |
| `startAt`| `Date` | 否   | 任职开始时间                                           |
| `endAt`  | `Date` | 否   | 离任时间；**显式传 `null` 表示恢复在职**，不传则不改动 |
| `status` | `Int`  | 否   | `1` 在职 / `0` 离任                                    |

> `endAt` 用「字段是否存在」区分「不改」和「清空」，与 [16.2.4](#1624-更新职务) 同一套 `FieldPresence` 机制。

> 示例
> ```http
> ### 更新任职记录
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/user-post/7
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "status": 0,
>   "endAt": "2026-10-27T18:00:00+08:00"
> }
> ```

- 响应

`data` 为更新后的任职记录。

- 失败

| `errorCode`       | `errorMessage`     |
| ----------------- | ------------------ |
| `USER-POST-404`   | 任职记录不存在     |

#### 16.6.4 取消岗位

> 删除任职记录（解绑），不删除岗位本身。

- Endpoint : `DELETE /api/sys-server/user-post/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明             |
| ---- | ------ | ---- | ---------------- |
| `id` | `Long` | 是   | 任职记录主键     |

> 示例
> ```http
> ### 取消岗位
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/user-post/7
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的任职记录。

- 失败

| `errorCode`       | `errorMessage`     |
| ----------------- | ------------------ |
| `USER-POST-404`   | 任职记录不存在     |

---

### 16.7 岗位-角色 (`/api/sys-server/post-role`)

> 岗位与角色的多对多绑定。岗位带上角色，角色再带权限，这是权限链路的主干：
> **用户 → 岗位 → 角色 → 权限**（`user_post` → `post_role` → `role_perm`）。

#### 16.7.1 查询岗位角色

> 按岗位 id 查询它拥有的角色。

- Endpoint : `GET /api/sys-server/post-roles`

- 请求

**查询参数**

| 字段     | 类型   | 必填 | 说明     |
| -------- | ------ | ---- | -------- |
| `postId` | `Long` | 是   | 岗位 id  |

> 示例
> ```http
> ### 查询岗位角色
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/post-roles
> ?postId=7
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`PostRole` 字段**：

| 字段       | 类型     | 必填 | 说明                           |
| ---------- | -------- | ---- | ------------------------------ |
| `id`       | `Long`   | 是   | 绑定记录主键                   |
| `postId`   | `Long`   | 是   | 岗位 id                        |
| `roleId`   | `Long`   | 是   | 角色 id                        |
| `roleName` | `String` | 是   | 角色名称（冗余字段，仅展示）   |
| `roleCode` | `String` | 是   | 角色编码（冗余字段，仅展示）   |
| `remark`   | `String` | 否   | 角色备注（冗余字段，仅展示）   |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     { "id": 5, "postId": 7, "roleId": 3, "roleName": "研发管理员", "roleCode": "RD_ADMIN", "remark": "研发中心管理员" }
>   ]
> }
> ```

#### 16.7.2 分配角色

> 给岗位绑定一个角色。

- Endpoint : `POST /api/sys-server/post-role`

- 请求

`Content-Type: application/json`

| 字段     | 类型   | 必填 | 说明               |
| -------- | ------ | ---- | ------------------ |
| `postId` | `Long` | 是   | 岗位 id，必须存在  |
| `roleId` | `Long` | 是   | 角色 id，必须存在  |

> 示例
> ```http
> ### 给岗位分配角色
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/post-role
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "postId": 7,
>   "roleId": 3
> }
> ```

- 响应

`data` 为新建的绑定记录，字段同 [16.7.1](#1671-查询岗位角色) 的 `PostRole`。

- 失败

| `errorCode`       | `errorMessage`       |
| ----------------- | -------------------- |
| `POST-ROLE-400`   | 岗位不存在           |
| `POST-ROLE-400`   | 角色不存在           |
| `POST-ROLE-409`   | 该岗位已绑定此角色   |

#### 16.7.3 移除岗位上的角色

> 删除绑定记录（解绑），不删除角色本身。

- Endpoint : `DELETE /api/sys-server/post-role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 绑定记录主键 |

> 示例
> ```http
> ### 移除岗位上的角色
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/post-role/5
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的绑定记录。

- 失败

| `errorCode`       | `errorMessage`     |
| ----------------- | ------------------ |
| `POST-ROLE-404`   | 绑定记录不存在     |

---

### 16.8 用户-额外角色 (`/api/sys-server/user-extra-role`)

> 绕过职务、直接授予用户的角色，可以带过期时间（如临时授权）。

#### 16.8.1 查询用户额外角色

> 按用户 id 查询其额外角色。

- Endpoint : `GET /api/sys-server/user-extra-roles`

- 请求

**查询参数**

| 字段    | 类型   | 必填 | 说明     |
| ------- | ------ | ---- | -------- |
| `userId`| `Long` | 是   | 用户 id  |

> 示例
> ```http
> ### 查询用户额外角色
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/user-extra-roles
> ?userId=2
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`UserExtraRole` 字段**：

| 字段      | 类型     | 必填 | 说明                              |
| --------- | -------- | ---- | --------------------------------- |
| `id`      | `Long`   | 是   | 绑定记录主键                      |
| `userId`  | `Long`   | 是   | 用户 id                           |
| `roleId`  | `Long`   | 是   | 角色 id                           |
| `expireAt`| `Date`   | 否   | 过期时间，`null` 表示永久有效     |
| `roleName`| `String` | 是   | 角色名称（冗余字段，仅展示）      |
| `roleCode`| `String` | 是   | 角色编码（冗余字段，仅展示）      |
| `remark`  | `String` | 是   | 角色备注（冗余字段，仅展示）      |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 2,
>       "userId": 2,
>       "roleId": 5,
>       "expireAt": null,
>       "roleName": "访客",
>       "roleCode": "guest",
>       "remark": "只读访客角色"
>     }
>   ]
> }
> ```

#### 16.8.2 分配额外角色

> 给用户直授一个角色。同一用户 + 同一角色只能有一条记录。

- Endpoint : `POST /api/sys-server/user-extra-role`

- 请求

`Content-Type: application/json`

| 字段      | 类型   | 必填 | 说明                        |
| --------- | ------ | ---- | --------------------------- |
| `userId`  | `Long` | 是   | 用户 id，必须存在           |
| `roleId`  | `Long` | 是   | 角色 id，必须存在           |
| `expireAt`| `Date` | 否   | 过期时间，`null` 表示永久   |

服务端生成字段：`id`。

> 示例
> ```http
> ### 分配额外角色
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/user-extra-role
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "userId": 2,
>   "roleId": 5,
>   "expireAt": "2026-12-31T23:59:59+08:00"
> }
> ```

- 响应

`data` 为新建的绑定记录，字段同 [16.8.1](#1681-查询用户额外角色) 的 `UserExtraRole`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 5,
>     "userId": 2,
>     "roleId": 5,
>     "expireAt": "2026-12-31T23:59:59+08:00",
>     "roleName": "访客",
>     "roleCode": "guest",
>     "remark": "只读访客角色"
>   }
> }
> ```

- 失败

| `errorCode`            | `errorMessage`           |
| ---------------------- | ------------------------ |
| `USER-EXTRA-ROLE-400`  | 用户不存在               |
| `USER-EXTRA-ROLE-400`  | 角色不存在               |
| `USER-EXTRA-ROLE-409`  | 该用户已拥有此额外角色   |

#### 16.8.3 更新额外角色

> 调整额外角色的过期时间。

- Endpoint : `PUT /api/sys-server/user-extra-role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 绑定记录主键 |

`Content-Type: application/json`

| 字段      | 类型   | 必填 | 说明                      |
| --------- | ------ | ---- | ------------------------- |
| `expireAt`| `Date` | 否   | 过期时间，`null` 永久有效 |

> 示例
> ```http
> ### 更新额外角色
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/user-extra-role/5
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "expireAt": null
> }
> ```

- 响应

`data` 为更新后的绑定记录。

- 失败

| `errorCode`            | `errorMessage`     |
| ---------------------- | ------------------ |
| `USER-EXTRA-ROLE-404`  | 绑定记录不存在     |

#### 16.8.4 移除额外角色

- Endpoint : `DELETE /api/sys-server/user-extra-role/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明         |
| ---- | ------ | ---- | ------------ |
| `id` | `Long` | 是   | 绑定记录主键 |

> 示例
> ```http
> ### 移除额外角色
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/user-extra-role/5
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的绑定记录。

- 失败

| `errorCode`            | `errorMessage`     |
| ---------------------- | ------------------ |
| `USER-EXTRA-ROLE-404`  | 绑定记录不存在     |

---

### 16.9 角色-权限 (`/api/sys-server/role-perm`)

> 角色与权限的多对多绑定，是「谁能做什么」的最终落点。
>
> 授权面板（`src/pages/system/components/RolePermDrawer.tsx`）的做法是：**在抽屉里直接勾选权限树 → 点「保存」→ 一次调用 [16.9.4](#1694-批量保存角色权限) 的批量接口同步权限**。`POST` / `DELETE` 单条接口保留给单个授权场景，勾选后需点保存才生效。

#### 16.9.1 查询角色权限

> 按角色 id 查询它已拥有的权限绑定。

- Endpoint : `GET /api/sys-server/role-perms`

- 请求

**查询参数**

| 字段    | 类型   | 必填 | 说明     |
| ------- | ------ | ---- | -------- |
| `roleId`| `Long` | 是   | 角色 id  |

> 示例
> ```http
> ### 查询角色权限
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/role-perms
> ?roleId=2
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`RolePerm` 字段**：

| 字段      | 类型     | 必填 | 说明                              |
| --------- | -------- | ---- | --------------------------------- |
| `id`      | `Long`   | 是   | 绑定记录主键                      |
| `roleId`  | `Long`   | 是   | 角色 id                           |
| `permId`  | `Long`   | 是   | 权限 id                           |
| `permCode`| `String` | 是   | 权限标识（冗余字段，仅展示）      |
| `permName`| `String` | 是   | 权限名称（冗余字段，仅展示）      |
| `permType`| `String` | 是   | `menu` / `api` / `button`         |

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "roleId": 1,
>       "permId": 1,
>       "permCode": "user:menu:view",
>       "permName": "用户管理",
>       "permType": "menu"
>     }
>   ]
> }
> ```

#### 16.9.2 分配权限

> 给角色新增一个权限。同一角色 + 同一权限只能有一条记录。

- Endpoint : `POST /api/sys-server/role-perm`

- 请求

`Content-Type: application/json`

| 字段   | 类型   | 必填 | 说明           |
| ------ | ------ | ---- | -------------- |
| `roleId`| `Long` | 是   | 角色 id，必须存在 |
| `permId`| `Long` | 是   | 权限 id，必须存在 |

服务端生成字段：`id`。

> 示例
> ```http
> ### 分配权限
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/role-perm
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "roleId": 2,
>   "permId": 2
> }
> ```

- 响应

`data` 为新建的绑定记录，字段同 [16.9.1](#1691-查询角色权限) 的 `RolePerm`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 13,
>     "roleId": 2,
>     "permId": 2,
>     "permCode": "user:button:create",
>     "permName": "新建用户",
>     "permType": "button"
>   }
> }
> ```

- 失败

| `errorCode`     | `errorMessage`         |
| --------------- | ---------------------- |
| `ROLE-PERM-400` | 角色不存在             |
| `ROLE-PERM-400` | 权限不存在             |
| `ROLE-PERM-409` | 该角色已拥有此权限     |

#### 16.9.3 移除角色的权限

> 删除权限绑定。**注意 `:id` 是绑定记录的主键，不是 `permId`。**

- Endpoint : `DELETE /api/sys-server/role-perm/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明             |
| ---- | ------ | ---- | ---------------- |
| `id` | `Long` | 是   | 绑定记录主键     |

> 示例
> ```http
> ### 移除角色的权限
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/role-perm/13
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的绑定记录。

- 失败

| `errorCode`     | `errorMessage`     |
| --------------- | ------------------ |
| `ROLE-PERM-404` | 绑定记录不存在     |

#### 16.9.4 批量保存角色权限

> 角色授权面板点「保存」时调用。**一次请求提交全部权限**，服务端按 `permIds` 全量同步该角色的权限绑定：多余的绑定删除、缺失的绑定新增。
>
> 语义是**覆盖式（幂等）**：`permIds` 就是保存后该角色应拥有的权限全集，传空数组表示清空该角色的全部权限。
>
> 实现要点：「删除 + 新增」要在同一个事务里完成，避免中途失败导致角色权限被清空。

- Endpoint : `PUT /api/sys-server/role-perm`

- 请求

`Content-Type: application/json`

| 字段      | 类型     | 必填 | 说明                                             |
| --------- | -------- | ---- | ------------------------------------------------ |
| `roleId`  | `Long`   | 是   | 角色 id，必须存在                                |
| `permIds` | `Long[]` | 是   | 保存后该角色应拥有的权限 id 全集（空数组=清空） |

> 示例
> ```http
> ### 批量保存角色权限
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/role-perm
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "roleId": 2,
>   "permIds": [1, 2, 5, 8]
> }
> ```

- 响应

`data` 为保存后该角色的权限绑定列表，字段同 [16.9.1](#1691-查询角色权限) 的 `RolePerm`。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "roleId": 2,
>       "permId": 1,
>       "permCode": "user:menu:view",
>       "permName": "用户管理",
>       "permType": "menu"
>     }
>   ]
> }
> ```

- 失败

| `errorCode`     | `errorMessage` |
| --------------- | -------------- |
| `ROLE-PERM-400` | 角色不存在     |
| `ROLE-PERM-400` | 权限不存在     |

---

### 16.10 商户管理 (`/api/sys-server/tenant`)

> 商户（租户）是多租户体系里最外层的隔离单位。`tenant_code` 是业务标识，全局唯一；商户下面挂着部门、职务、用户、角色、权限（这些表都带 `tenant_id` 列）。
>
> 本节只覆盖**商户本身**的维护。租户内的数据隔离由各业务接口按 `tenantId` 自行过滤，不在本节范围内。
>
> 与 §16.1 ~ §16.9 的区别：那几节是租户**内部**的组织与授权管理；本节是**平台侧**维护商户档案。前端是**顶级菜单** `/tenants`（不在 `/system/*` 下），服务层封装在 `src/services/system/tenants.ts`。

#### 16.10.1 查询商户列表

> 分页查询商户，支持按名称 / 编码 / 状态过滤。

- Endpoint : `GET /api/sys-server/tenants`

- 请求

**查询参数**

| 字段         | 类型     | 必填 | 说明                          |
| ------------ | -------- | ---- | ----------------------------- |
| `page`       | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1` |
| `size`       | `Int`    | 是   | 每页大小，默认 `10`           |
| `tenantName` | `String` | 否   | 商户名称，模糊匹配            |
| `tenantCode` | `String` | 否   | 商户编码，模糊匹配            |
| `status`     | `Int`    | 否   | 状态：1 正常 0 禁用 -1 注销   |

> 示例
> ```http
> ### 查询商户列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/tenants
> ?page=1
> &size=10
> &status=1
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`Tenant` 字段**：

| 字段               | 类型     | 必填 | 说明                                            |
| ------------------ | -------- | ---- | ----------------------------------------------- |
| `id`               | `Long`   | 是   | 商户主键                                        |
| `tenantName`       | `String` | 是   | 商户名称                                        |
| `tenantCode`       | `String` | 是   | 商户编码（**全局唯一**，业务标识）              |
| `contactName`      | `String` | 否   | 联系人                                          |
| `contactPhone`     | `String` | 否   | 联系电话                                        |
| `email`            | `String` | 否   | 商户邮箱                                        |
| `logo`             | `String` | 否   | 商户 logo 地址                                  |
| `address`          | `String` | 否   | 商户地址                                        |
| `businessLicense`  | `String` | 否   | 营业执照编号                                    |
| `status`           | `Int`    | 是   | 状态：1 正常 0 禁用 -1 注销，默认 `1`          |
| `expireTime`       | `Date`   | 否   | 到期时间，`null` 表示长期有效                   |
| `remark`           | `String` | 否   | 备注                                            |
| `createTime`       | `Date`   | 是   | 创建时间                                        |

服务端维护、前端不消费的字段：`createBy` / `updateBy`（操作人 user id）、`updateTime`。

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 2,
>         "tenantName": "示例商户",
>         "tenantCode": "demo",
>         "contactName": "张三",
>         "contactPhone": "13900000001",
>         "email": "demo@tjava.com",
>         "logo": "",
>         "address": "上海市浦东新区",
>         "businessLicense": "91310000MA01DEMO01",
>         "status": 1,
>         "expireTime": "2027-12-31",
>         "remark": "演示用商户",
>         "createTime": "2026-02-01T09:00:00+08:00"
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

#### 16.10.2 查询全部商户

> 下拉选择用的全量商户，**扁平数组、不分页**。字段同 [16.10.1](#16101-查询商户列表) 的 `Tenant`。
>
> 顶栏「当前商户」切换下拉用的是这个接口（只有平台用户可见）。

- Endpoint : `GET /api/sys-server/tenants/all`

- 请求

无

> 示例
> ```http
> ### 查询全部商户
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/tenants/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为商户数组。

> 示例
> ```json
> {
>   "success": true,
>   "data": [
>     {
>       "id": 1,
>       "tenantName": "平台管理",
>       "tenantCode": "admin",
>       "status": 1,
      "expireTime": null,
      "createTime": "2026-01-01T09:00:00+08:00"
    }
  ]
}
```

#### 16.10.3 创建商户

- Endpoint : `POST /api/sys-server/tenant`

- 请求

`Content-Type: application/json`

| 字段              | 类型     | 必填 | 说明                                                     |
| ----------------- | -------- | ---- | -------------------------------------------------------- |
| `tenantName`      | `String` | 是   | 商户名称                                                 |
| `tenantCode`      | `String` | 是   | 商户编码（全局唯一），字母开头，只能含字母、数字、下划线 |
| `contactName`     | `String` | 否   | 联系人                                                   |
| `contactPhone`    | `String` | 否   | 联系电话                                                 |
| `email`           | `String` | 否   | 商户邮箱                                                 |
| `logo`            | `String` | 否   | 商户 logo 地址                                           |
| `address`         | `String` | 否   | 商户地址                                                 |
| `businessLicense` | `String` | 否   | 营业执照编号                                             |
| `status`          | `Int`    | 否   | 状态：1 正常 0 禁用 -1 注销，缺省 `1`                   |
| `expireTime`      | `Date`   | 否   | 到期时间，`null` / 省略表示长期有效                       |
| `remark`          | `String` | 否   | 备注                                                     |

服务端生成字段：`id`、`createTime`、`updateTime`、`createBy`、`updateBy`。

> **开通动作**（创建商户时一并完成，均不影响接口返回）：
>
> 1. 建「管理员」角色（`admin`）并绑定 sys-server / bpm-server 下非平台特有的权限；
> 2. 建管理员账号（`admin`，邮箱取商户邮箱，初始密码通过邮件下发）；
> 3. 往平台 `sys-server` client 的 `redirectUri` 里追加一条商户登录回调：
>    取该 client 已有的回调地址作模板，**只把子域名换成 `tenantCode`**，其余（scheme、域名后缀、端口、路径）照抄。
>    例如模板 `https://admin.myservice.xin/api/sys-server/login/oauth2/code/sys-server`
>    → 商户 `demo` 追加 `https://demo.myservice.xin/api/sys-server/login/oauth2/code/sys-server`。
>    已存在则不重复追加；client 上找不到带子域名的模板时只记 WARN 日志，商户照常创建。

> 示例
> ```http
> ### 创建商户
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/tenant
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "tenantName": "示例商户",
>   "tenantCode": "demo",
>   "contactName": "张三",
>   "contactPhone": "13900000001",
>   "email": "demo@tjava.com",
>   "status": 1,
>   "expireTime": "2027-12-31",
>   "remark": "演示用商户"
> }
> ```

- 响应

`data` 为新建的商户对象，字段同 [16.10.1](#16101-查询商户列表) 的 `Tenant`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "id": 2,
>     "tenantName": "示例商户",
>     "tenantCode": "demo",
>     "status": 1,
>     "expireTime": "2027-12-31",
>     "createTime": "2026-02-01T09:00:00+08:00"
>   }
> }
> ```

- 失败

| `errorCode`   | `errorMessage`                                          | 触发条件                     |
| ------------- | ------------------------------------------------------- | ---------------------------- |
| `TENANT-400`  | 商户名称和商户编码不能为空                               | 必填项缺失                   |
| `TENANT-400`  | 商户编码格式不正确（字母开头，只能含字母、数字、下划线） | 编码不满足格式               |
| `TENANT-409`  | 商户编码已存在                                           | `tenantCode` 与已有商户重复  |

#### 16.10.4 更新商户

> 字段语义与创建一致，**只更新传了的字段**。`expireTime` 传 `null` 表示改为长期有效。

- Endpoint : `PUT /api/sys-server/tenant/:id`

- 请求

`Content-Type: application/json`

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 商户主键 |

**请求体**：字段同 [16.10.3](#16103-创建商户)，全部可选。

> 示例
> ```http
> ### 更新商户
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/tenant/2
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "contactPhone": "13900000002",
>   "status": 0
> }
> ```

- 响应

`data` 为更新后的商户对象，字段同 [16.10.1](#16101-查询商户列表) 的 `Tenant`。

- 失败

| `errorCode`   | `errorMessage`                                          | 触发条件                     |
| ------------- | ------------------------------------------------------- | ---------------------------- |
| `TENANT-404`  | 商户不存在                                               | id 查不到                    |
| `TENANT-400`  | 商户编码格式不正确（字母开头，只能含字母、数字、下划线） | 编码不满足格式               |
| `TENANT-409`  | 商户编码已存在                                           | 改成别的商户已用的编码       |

#### 16.10.5 删除商户

- Endpoint : `DELETE /api/sys-server/tenant/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 商户主键 |

> 示例
> ```http
> ### 删除商户
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/tenant/2
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的商户对象。

- 失败

| `errorCode`  | `errorMessage` | 触发条件 |
| ------------ | -------------- | -------- |
| `TENANT-404` | 商户不存在     | id 查不到 |

> 删除商户会连带影响该商户下的部门、用户、角色等数据，生产环境建议先禁用（`status=0`）而不是直接删。

#### 16.10.6 导出商户

> 把全部商户导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。

- Endpoint : `GET /api/sys-server/tenant/export`

- 请求

无参数。

> 示例
> ```http
> ### 导出商户
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/tenant/export
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                        |
| --------------------- | ------------------------------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`        |
| `Content-Disposition` | `attachment; filename="tenants-2026-11-10.xlsx"`                          |

Body 为 xlsx 文件字节流（`Sheet: Tenants`，1 行表头 + N 行商户）。

**导出列**：

| 列           | 类型     | 说明                                    |
| ------------ | -------- | --------------------------------------- |
| 商户名称     | `String` |                                         |
| 商户编码     | `String` | 全局唯一                                |
| 联系人       | `String` |                                         |
| 联系电话     | `String` |                                         |
| 商户邮箱     | `String` |                                         |
| 商户Logo地址 | `String` |                                         |
| 商户地址     | `String` |                                         |
| 营业执照编号 | `String` |                                         |
| 状态         | `String` | `正常` / `禁用` / `注销`                |
| 到期时间     | `String` | `yyyy-MM-dd`；长期有效为空              |
| 备注         | `String` |                                         |

- 失败

| `errorCode`    | `errorMessage` |
| -------------- | -------------- |
| `TENANT-500`   | 导出失败       |

#### 16.10.7 下载导入模板

> 下载批量导入商户用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.10.6](#16106-导出商户) 的导出列一致。

- Endpoint : `GET /api/sys-server/tenant/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载商户导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/tenant/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                  |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="tenants-import-template.xlsx"`  |

Body 为 xlsx 文件字节流（`Sheet: Tenants`，1 行表头，无示例数据）。

#### 16.10.8 批量导入商户

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的商户编码会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失、编码格式不对等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/tenant/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                            |
| ------------------- | --------- | ---- | --------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析       |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的商户（按 `tenantCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列           | 类型     | 必填 | 约束                                                                             |
| ------------ | -------- | ---- | -------------------------------------------------------------------------------- |
| 商户名称     | `String` | 是   | —                                                                                |
| 商户编码     | `String` | 是   | 全局唯一；字母开头，只能含字母、数字、下划线                                      |
| 联系人       | `String` | 否   | —                                                                                |
| 联系电话     | `String` | 否   | —                                                                                |
| 商户邮箱     | `String` | 否   | 邮箱格式                                                                          |
| 商户Logo地址 | `String` | 否   | —                                                                                |
| 商户地址     | `String` | 否   | —                                                                                |
| 营业执照编号 | `String` | 否   | —                                                                                |
| 状态         | `String` | 否   | `正常` / `禁用` / `注销`；留空默认 `正常`                                         |
| 到期时间     | `String` | 否   | `yyyy-MM-dd`；留空表示长期有效                                                    |
| 备注         | `String` | 否   | —                                                                                |

> 示例
> ```http
> ### 批量导入商户
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/tenant/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="tenants.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

| 字段      | 类型           | 必填 | 说明               |
| --------- | -------------- | ---- | ------------------ |
| `success` | `Boolean`      | 是   | 是否成功接收并处理 |
| `data`    | `ImportResult` | 是   | 见下表             |

**`ImportResult`**

| 字段          | 类型                   | 必填 | 说明                                                                 |
| ------------- | ---------------------- | ---- | -------------------------------------------------------------------- |
| `imported`    | `Int`                  | 是   | 新建成功的条数                                                       |
| `skipped`     | `Int`                  | 是   | 商户编码已存在且 `overwriteExisting=false`，被跳过的条数             |
| `overwritten` | `Int`                  | 是   | 商户编码已存在且 `overwriteExisting=true`，被覆盖更新的条数          |
| `failed`      | `Array<ImportFailure>` | 是   | 行级错误明细；包含它们的条目不会改变 `imported/skipped/overwritten` 计数 |

**`ImportFailure`**

| 字段    | 类型     | 必填 | 说明                                |
| ------- | -------- | ---- | ----------------------------------- |
| `row`   | `Int`    | 是   | Excel 文件中的行号（含表头，从 `2` 起） |
| `code`  | `String` | 是   | 该行的商户编码；若该行无值则为 `-`  |
| `reason`| `String` | 是   | 错误原因（多个错误以中文分号分隔）  |

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 3,
>     "skipped": 1,
>     "overwritten": 0,
>     "failed": [
>       { "row": 4, "code": "demo_02", "reason": "商户编码格式不正确（字母开头，只能含字母、数字、下划线）" },
>       { "row": 6, "code": "-", "reason": "商户名称必填；商户编码必填" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode`   | `errorMessage`             | 触发条件                               |
| ------------- | -------------------------- | -------------------------------------- |
| `TENANT-400`  | 请上传 xlsx 文件           | `file` 字段缺失或非 `.xlsx`            |
| `TENANT-400`  | 表头不正确，应为：…         | 文件存在但表头与模板不符，无法继续解析 |

---

### 16.11 岗位管理 (`/api/sys-server/post`)

> 岗位 = **部门 + 职务**（再加自己的名称 / 编码），是「用户 → 岗位 → 角色 → 权限」授权链的起点。
>
> - 职务只是字典（[16.2](#162-职务管理-apisystemposition)），同一个「研发总监」可以被多个部门的岗位复用；
> - 岗位必须挂在部门下，用户也必须归属部门，所以「用户挂岗位」天然就是「用户挂在部门下」；
> - 一个部门下岗位名称不允许重复，岗位编码全局唯一。
>
> 前端页面 `/system/post`（`src/pages/system/post/index.tsx`），服务层 `src/services/system/posts.ts`。
>
> 岗位支持批量导入 / 导出（[16.11.6](#16116-导出岗位) ~ [16.11.8](#16118-批量导入岗位)），导入用**部门编码 + 职务编码**关联，跨环境导出的文件可以直接导到另一个租户。

#### 16.11.1 查询岗位列表

> 分页查询岗位，支持按名称 / 编码 / 部门（含子部门）/ 职务 / 状态过滤。

- Endpoint : `GET /api/sys-server/posts`

- 请求

**查询参数**

| 字段         | 类型     | 必填 | 说明                                                     |
| ------------ | -------- | ---- | -------------------------------------------------------- |
| `page`       | `Int`    | 是   | 当前页码，从 `1` 开始，默认 `1`                           |
| `size`       | `Int`    | 是   | 每页大小，默认 `10`                                       |
| `postName`   | `String` | 否   | 岗位名称，模糊匹配                                        |
| `postCode`   | `String` | 否   | 岗位编码，模糊匹配                                        |
| `deptId`     | `Long`   | 否   | 所属部门 id（精确），**含该部门的所有子部门**             |
| `positionId` | `Long`   | 否   | 关联职务 id（精确）                                       |
| `status`     | `Int`    | 否   | `1` 启用 / `0` 停用                                       |

> 示例
> ```http
> ### 查询岗位列表
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/posts
> ?page=1
> &size=10
> &deptId=12
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

**`Post` 字段**：

| 字段         | 类型     | 必填 | 说明                                     |
| ------------ | -------- | ---- | ---------------------------------------- |
| `id`         | `Long`   | 是   | 岗位主键                                 |
| `deptId`     | `Long`   | 是   | 所属部门 id                              |
| `deptName`   | `String` | 是   | 所属部门名称（冗余字段，仅展示）         |
| `deptCode`   | `String` | 是   | 所属部门编码（冗余字段，导出用）         |
| `positionId` | `Long`   | 是   | 关联职务 id                              |
| `posName`    | `String` | 是   | 关联职务名称（冗余字段，仅展示）         |
| `posCode`    | `String` | 是   | 关联职务编码（冗余字段，仅展示）         |
| `postName`   | `String` | 是   | 岗位名称                                 |
| `postCode`   | `String` | 是   | 岗位编码（全局唯一）                     |
| `sort`       | `Int`    | 是   | 排序，越小越靠前                         |
| `status`     | `Int`    | 是   | `1` 启用 / `0` 停用                      |
| `createTime` | `Date`   | 是   | 创建时间                                 |
| `userCount`  | `Long`   | 否   | 该岗位上的在职人数（冗余字段，仅列表展示）|

> `post` 表另有三个内部冗余列 `company_id` / `subsidiary_id` / `top_dept_id`（所属部门上溯到的公司 / 子公司 / 顶级部门），
> 供候选池「落人」按组织范围直接查岗位，不在接口里返回。写入时由 `PostRedundantRefresher` 维护，
> 口径见 [13.4](#134-列出我的待办任务)。

分页字段同 [16.0](#160-公共约定)：`data.list` / `data.page` / `data.size` / `data.total`。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "list": [
>       {
>         "id": 7,
>         "deptId": 12,
>         "deptName": "研发中心",
>         "deptCode": "RD_CENTER",
>         "positionId": 2,
>         "posName": "研发总监",
>         "posCode": "RD_DIRECTOR",
>         "postName": "研发中心-研发总监",
>         "postCode": "RD_CENTER_DIRECTOR",
>         "sort": 0,
>         "status": 1,
>         "createTime": "2026-02-15T10:30:00+08:00",
>         "userCount": 1
>       }
>     ],
>     "page": 1,
>     "size": 10,
>     "total": 1
>   }
> }
> ```

#### 16.11.2 查询全部岗位

> 下拉选择 / 分配岗位用的全量岗位，**扁平数组、不分页**，按 `sort` + `id` 升序。

- Endpoint : `GET /api/sys-server/posts/all`

- 请求

**查询参数**

| 字段         | 类型   | 必填 | 说明                                 |
| ------------ | ------ | ---- | ------------------------------------ |
| `deptId`     | `Long` | 否   | 所属部门 id，含子部门                |
| `positionId` | `Long` | 否   | 关联职务 id                          |

> 示例
> ```http
> ### 查询全部岗位
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/posts/all
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为岗位数组，字段同 [16.11.1](#16111-查询岗位列表) 的 `Post`（`userCount` 不返回）。

#### 16.11.3 创建岗位

- Endpoint : `POST /api/sys-server/post`

- 请求

`Content-Type: application/json`

| 字段         | 类型     | 必填 | 说明                             |
| ------------ | -------- | ---- | -------------------------------- |
| `deptId`     | `Long`   | 是   | 所属部门 id，必须是已存在的部门  |
| `positionId` | `Long`   | 是   | 关联职务 id，必须是已存在的职务  |
| `postName`   | `String` | 是   | 岗位名称，不超过 100 字符        |
| `postCode`   | `String` | 是   | 岗位编码，不超过 50 字符，全局唯一 |
| `sort`       | `Int`    | 否   | 排序，缺省 `0`                   |
| `status`     | `Int`    | 否   | `1` 启用 / `0` 停用，缺省 `1`    |

服务端生成字段：`id`、`createTime`。

> 示例
> ```http
> ### 创建岗位
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/post
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "deptId": 12,
>   "positionId": 2,
>   "postName": "研发中心-研发总监",
>   "postCode": "RD_CENTER_DIRECTOR",
>   "sort": 0,
>   "status": 1
> }
> ```

- 响应

`data` 为新建的岗位，字段同 [16.11.1](#16111-查询岗位列表) 的 `Post`。

- 失败

| `errorCode`   | `errorMessage`             |
| ------------- | -------------------------- |
| `POST-400`    | 所属部门不能为空           |
| `POST-400`    | 所属部门不存在             |
| `POST-400`    | 关联职务不能为空           |
| `POST-400`    | 关联职务不存在             |
| `POST-400`    | 岗位名称和岗位编码不能为空 |
| `POST-400`    | 岗位名称长度不能超过100个字符 |
| `POST-400`    | 岗位编码长度不能超过50个字符  |
| `POST-400`    | 岗位状态不合法             |
| `POST-409`    | 岗位编码已存在             |
| `POST-409`    | 该部门下已存在同名岗位     |

#### 16.11.4 更新岗位

> 更新岗位；未传的字段保持原值。部门与职务**不能清空**，传了就必须是存在的 id。

- Endpoint : `PUT /api/sys-server/post/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 岗位主键 |

`Content-Type: application/json`，请求体字段同 [16.11.3](#16113-创建岗位)（全部可选）。

> 示例
> ```http
> ### 更新岗位
> @host = http://auth.tjava.com
>
> PUT {{host}}/api/sys-server/post/7
> Content-Type: application/json
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
>
> {
>   "postName": "研发中心-技术总监",
>   "sort": 5
> }
> ```

- 响应

`data` 为更新后的岗位。

- 失败

| `errorCode`   | `errorMessage`             |
| ------------- | -------------------------- |
| `POST-404`    | 岗位不存在                 |
| `POST-400`    | 所属部门不存在             |
| `POST-400`    | 关联职务不存在             |
| `POST-400`    | 岗位状态不合法             |
| `POST-409`    | 岗位编码已存在             |
| `POST-409`    | 该部门下已存在同名岗位     |

#### 16.11.5 删除岗位

> 删除岗位。**还有用户挂在该岗位、或该岗位仍绑定角色时禁止删除。**

- Endpoint : `DELETE /api/sys-server/post/:id`

- 请求

**路径参数**

| 字段 | 类型   | 必填 | 说明     |
| ---- | ------ | ---- | -------- |
| `id` | `Long` | 是   | 岗位主键 |

> 示例
> ```http
> ### 删除岗位
> @host = http://auth.tjava.com
>
> DELETE {{host}}/api/sys-server/post/7
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

`data` 为被删除的岗位。

- 失败

| `errorCode`   | `errorMessage`         |
| ------------- | ---------------------- |
| `POST-404`    | 岗位不存在             |
| `POST-409`    | 岗位已分配给用户，不能删除 |
| `POST-409`    | 岗位已绑定角色，不能删除   |

---

#### 16.11.6 导出岗位

> 把全部岗位导出成 xlsx。**导出的列与导入模板完全一致**，所以导出的文件改完可以直接再导回来。
> 行按 `sort` 升序（同级按 `id`）排列，「部门」「职务」「角色」导出的是**编码**，不是 id。

- Endpoint : `GET /api/sys-server/post/export`

- 请求

无参数。

> 示例
> ```http
> ### 导出岗位
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/post/export
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                 |
| --------------------- | ------------------------------------------------------------------ |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="posts-2026-11-24.xlsx"`                      |

Body 为 xlsx 文件字节流（`Sheet: Posts`，1 行表头 + N 行岗位）。

**导出列**：

| 列       | 类型     | 说明                                                   |
| -------- | -------- | ------------------------------------------------------ |
| 部门编码 | `String` | 岗位所属部门的 `deptCode`                              |
| 岗位名称 | `String` | 同一部门内唯一                                         |
| 岗位编码 | `String` | 全局唯一，也是导入时匹配已有岗位的键                   |
| 职务编码 | `String` | 岗位关联职务的 `posCode`                               |
| 角色编码 | `String` | 岗位已绑定角色的 `roleCode`，多个以半角逗号分隔；没有角色时为空 |
| 排序     | `Int`    | 越小越靠前                                             |
| 状态     | `String` | `启用` / `停用`                                        |

- 失败

| `errorCode`    | `errorMessage` |
| -------------- | -------------- |
| `POST-500`     | 导出失败       |

#### 16.11.7 下载导入模板

> 下载批量导入岗位用的空白 Excel 模板。只有 1 行表头、无示例数据，列与 [16.11.6](#16116-导出岗位) 的导出列一致。

- Endpoint : `GET /api/sys-server/post/import-template`

- 请求

无参数。

> 示例
> ```http
> ### 下载岗位导入模板
> @host = http://auth.tjava.com
>
> GET {{host}}/api/sys-server/post/import-template
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> ```

- 响应

| Header                | 值                                                                 |
| --------------------- | ------------------------------------------------------------------ |
| `Content-Type`        | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="posts-import-template.xlsx"`                 |

Body 为 xlsx 文件字节流（`Sheet: Posts`，1 行表头，无示例数据）。

#### 16.11.8 批量导入岗位

> 整份 .xlsx 上传到后端，**由后端完成解析、校验与批写入**，前端不解析 Excel。
> `overwriteExisting=true` 时已存在的岗位编码会被覆盖更新；否则跳过已存在的条目。
> 行级错误（表头不符、必填项缺失、部门 / 职务 / 角色编码不存在等）不会导致整批回滚，
> 而是累积到响应中的 `failed[]`，由前端展示给用户。

- Endpoint : `POST /api/sys-server/post/import`

- 请求

`Content-Type: multipart/form-data`

| 字段                | 类型      | 必填 | 说明                                                                      |
| ------------------- | --------- | ---- | ------------------------------------------------------------------------- |
| `file`              | `File`    | 是   | 通过模板生成的 `.xlsx` 文件，**整份上传**；后端做完整解析                 |
| `overwriteExisting` | `Boolean` | 否   | 是否覆盖已存在的岗位（按 `postCode` 匹配）；缺省 `false`，即遇到已存在则跳过 |

**模板列与每行约束**

| 列       | 类型     | 必填 | 约束                                                                                     |
| -------- | -------- | ---- | ---------------------------------------------------------------------------------------- |
| 部门编码 | `String` | 是   | 必须是**已存在**部门的 `deptCode`                                                        |
| 岗位名称 | `String` | 是   | 同一部门内唯一；与**其他岗位**重名时该行失败                                             |
| 岗位编码 | `String` | 是   | 全局唯一；文件内重复时保留第一行                                                         |
| 职务编码 | `String` | 是   | 必须是**已存在**职务的 `posCode`                                                         |
| 角色编码 | `String` | 否   | 可填多个，**半角逗号分隔**（全角逗号 / 分号 / 顿号也认）；每个都必须是**已存在**角色的 `roleCode`，有一个不存在则该行失败 |
| 排序     | `Int`    | 否   | 整数，留空按 `0`                                                                          |
| 状态     | `String` | 否   | `1` / `启用` / `enabled` 或 `0` / `停用` / `disabled`，留空按启用                         |

> 导出文件里「状态」写的是中文「启用 / 停用」，导入时也接受；改完直接导回来不会因为格式问题失败。

> 角色列**填了就按文件覆盖**该岗位的角色绑定（文件即最终状态）；**留空表示不修改**现有绑定，不会把岗位已有的角色清掉。
> 跳过（`skipped`）的岗位完全不动，角色绑定保持原样。

> 示例
> ```http
> ### 批量导入岗位
> @host = http://auth.tjava.com
>
> POST {{host}}/api/sys-server/post/import
> X-Timezone: Asia/Shanghai
> Accept-Language: zh-CN
> Content-Type: multipart/form-data; boundary=----xxx
>
> ------xxx
> Content-Disposition: form-data; name="file"; filename="posts.xlsx"
> Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
>
> <bytes>
> ------xxx
> Content-Disposition: form-data; name="overwriteExisting"
>
> true
> ------xxx--
> ```

- 响应

`data` 为 `ImportResult`，结构与 [16.2.8](#1628-批量导入职务) 完全一致（`imported` / `skipped` / `overwritten` / `failed[]`）。

> 示例
> ```json
> {
>   "success": true,
>   "data": {
>     "imported": 6,
>     "skipped": 1,
>     "overwritten": 2,
>     "failed": [
>       { "row": 5, "code": "RD_CENTER_LEAD", "reason": "职务编码不存在：RD_LEAD" }
>     ]
>   }
> }
> ```

- 失败

| `errorCode` | `errorMessage`                       | 触发条件                               |
| ----------- | ------------------------------------ | -------------------------------------- |
| `POST-400`  | 请上传岗位导入文件                    | `file` 字段缺失或非 `.xlsx`            |
| `POST-400`  | 表头不正确，应为：…                   | 文件存在但表头与模板不符，无法继续解析 |

---

## 附录：系统管理页面与接口对应关系

| 页面路由             | 页面文件                               | 用到的接口                                                       |
| -------------------- | -------------------------------------- | ---------------------------------------------------------------- |
| `/system/dept`       | `src/pages/system/dept/index.tsx`      | [16.1](#161-部门管理-apisystemdept)                              |
| `/system/position`   | `src/pages/system/position/index.tsx`  | [16.2](#162-职务管理-apisystemposition)                          |
| `/system/post`       | `src/pages/system/post/index.tsx`      | [16.11](#1611-岗位管理-apisystempost) + [16.7](#167-岗位-角色-apisystempost-role) |
| `/system/user`       | `src/pages/system/user/index.tsx`      | [16.3](#163-用户管理-apisystemuser) + [16.6](#166-用户-岗位-apisystemuser-post) + [16.8](#168-用户-额外角色-apisystemuser-extra-role) |
| `/system/role`       | `src/pages/system/role/index.tsx`      | [16.4](#164-角色管理-apisystemrole) + [16.9](#169-角色-权限-apisystemrole-perm) |
| `/system/permission` | `src/pages/system/permission/index.tsx` | [16.5](#165-权限管理-apisystempermission)                       |
| `/tenants`          | `src/pages/system/tenant/index.tsx`      | [16.10](#1610-商户管理-apisystemtenant)                        |
