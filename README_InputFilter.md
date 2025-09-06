# 输入过滤工具使用指南

## 概述

本工具致力于防止富文本输入攻击与 XSS 攻击，提供核心过滤方法、Vue 指令与 Mixins、全局输入拦截器与 HTTP 请求拦截器，支持灵活配置与渐进式集成。

- 核心过滤：`basic`、`rich`、`strict`
- 检测能力：富文本检测、危险内容检测
- 批量处理：对象/表单数据过滤与统计
- Vue 集成：指令与 Mixins 即插即用
- 全局能力：原生输入、表单与 HTTP 请求自动拦截

## 安装

```bash
npm i inputfilter
```

本地验证（已打包）：

```bash
npm i D:\sweet\code\inputFilter\inputfilter-1.0.0.tgz
```

## 快速开始

### 核心使用

```js
import {
  filterInput,
  filterRichText,
  filterStrict,
  hasDangerousContent,
  hasRichText,
  getFilterStats
} from 'inputfilter'

// 基础过滤：移除标签、危险模式、HTML 实体
const safeText = filterInput('<script>alert(1)</script>正常文本')
// => "正常文本"

// 富文本过滤：保留允许标签
const richText = filterRichText('<p>段落</p><script>危险</script><b>粗体</b>', {
  allowedTags: ['p', 'b', 'i', 'br']
})
// => "<p>段落</p><b>粗体</b>"

// 严格过滤：只允许纯文本，可配置允许字符集
const pureText = filterStrict('<p>HTML</p>&nbsp;实体<script>脚本</script>')
// => "HTML实体"

// 检测
hasDangerousContent('<img onerror=alert(1)>') // true
hasRichText('<p>text</p>') // true

// 统计
const stats = getFilterStats('原', '今')
```

### 过滤选项示例

```js
const options = {
  allowedTags: ['p', 'b', 'i', 'br'], // 富文本
  allowedAttributes: ['class', 'id'], // 富文本
  maxLength: 1000, // 通用
  removeHtmlTags: true, // 基础
  removeDangerousPatterns: true, // 基础
  removeHtmlEntities: true, // 基础/严格
  removeSpecialChars: true, // 严格
  allowedChars: /[\u4e00-\u9fa5a-zA-Z0-9\s\-_.!,?]/ // 严格
}
```

## 子路径导入（按需）

```js
import InputFilterCore from 'inputfilter/core'
import directives from 'inputfilter/directive'
import mixins from 'inputfilter/mixin'
import interceptor from 'inputfilter/interceptor'
import httpInterceptor from 'inputfilter/http-interceptor'
```

## Vue 指令

- `v-input-filter`（基础）
- `v-rich-text-filter`（富文本）
- `v-strict-filter`（严格）
- `v-safe-input`（基础安全别名）
- `v-custom-filter`（自定义函数）

```vue
<template>
  <!-- 基础过滤 -->
  <input v-input-filter="basic" />

  <!-- 富文本过滤 -->
  <textarea v-rich-text-filter="{ allowedTags: ['p', 'br', 'b'] }" />

  <!-- 严格过滤 -->
  <input v-strict-filter="{ maxLength: 50 }" />

  <!-- 安全输入（基础） -->
  <input v-safe-input="{ maxLength: 100 }" />

  <!-- 自定义过滤 -->
  <input v-custom-filter="{ customFilter: v => v.replace(/[^a-zA-Z0-9]/g, ''), maxLength: 20 }" />
</template>
```

```js
import {
  vInputFilter,
  vRichTextFilter,
  vStrictFilter,
  vSafeInput,
  vCustomFilter
} from 'inputfilter'
// 或
import directives from 'inputfilter/directive'
```

## Vue Mixins

- `inputFilterMixin`：提供 `filterInput`、`filterFormData`、`checkInputSafety`、`addInputFilterListeners` 等
- `formInputFilterMixin`：表单前置过滤（`beforeFormSubmit`）与字段模式配置
- `tableInputFilterMixin`：表格数据批量过滤与列模式配置

```js
import { inputFilterMixin } from 'inputfilter'

export default {
  mixins: [inputFilterMixin],
  methods: {
    onInputFilter(event, fieldName) {
      // 直接使用 mixin 中的方法
      this.onInputFilter(event, fieldName)
    }
  },
  mounted() {
    this.addInputFilterListeners()
  }
}
```

## 全局输入拦截器

自动拦截输入、粘贴与表单提交事件；支持对象批量过滤、危险统计、配置更新。

```js
import {
  filterInputValue,
  filterInputObject,
  getDangerInputStats,
  clearDangerInputStats,
  updateGlobalFilterConfig,
  addFieldFilterConfig,
  removeFieldFilterConfig,
  isInputSafe,
  getInputFilterMode
} from 'inputfilter'

updateGlobalFilterConfig({
  defaultMode: 'basic',
  fieldConfig: {
    strict: ['username', 'name', 'title', 'code', 'number', 'id', 'phone', 'mobile', 'email'],
    rich: ['content', 'body', 'text', 'message', 'comment', 'reply', 'detail'],
    basic: ['search', 'keyword', 'query', 'filter', 'sort', 'status', 'type', 'category']
  }
})
```

## HTTP 请求拦截器

支持 Axios/Vue Resource；提供方法白名单、URL 排除、请求头过滤、日志与统计。

```js
import axios from 'axios'
import {
  createAxiosInterceptors,
  filterHttpRequestData,
  getHttpFilterStats,
  addHttpExcludeUrl
} from 'inputfilter'

createAxiosInterceptors(axios)

const filtered = filterHttpRequestData({ name: '<script>恶意</script>', content: '<p>内容</p>' })
axios.post('/api/save', filtered)

addHttpExcludeUrl(/\/upload\//)
console.log(getHttpFilterStats())
```

## 实际应用场景

- 评论/反馈：`basic` + 长度限制 + 危险检测
- 用户资料字段：`strict` + 允许字符集
- 富文本内容：`rich` + 收敛标签白名单
- 搜索/筛选：`basic`，限制长度与特殊字符

## 安全建议

1. 客户端与服务端双重校验
2. 根据字段类型选择合适模式
3. 合理设置长度与字符集限制
4. 尽量开启实时过滤/提示
5. 记录可疑输入并监控

## 性能建议

- 仅在必要时过滤，避免重复
- 批量处理与结果缓存
- 关闭冗余日志，降低干扰

## 常见问题

- 自定义规则：使用 `FILTER_CONFIG` 或 `updateGlobalFilterConfig` 更新白名单与危险模式
- 长度变化评估：使用 `getFilterStats`
- 与 UI 框架：已兼容 Vue 2.x 与 Element UI 常见场景

## 变更日志（摘）

- v1.0.0 初始版本
- v1.0.1 完善 README 与指南
