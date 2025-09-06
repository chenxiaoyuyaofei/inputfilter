/**
 * Vue输入过滤指令
 * 自动过滤输入框内容，防止富文本输入攻击和XSS攻击
 */

import { filterInputValue, isInputSafe } from './inputFilterInterceptor'

/**
 * 输入过滤指令
 */
export const inputFilter = {
  bind(el, binding) {
    const config = {
      mode: binding.arg || 'basic', // 过滤模式: basic, rich, strict
      maxLength: binding.modifiers.maxLength ? parseInt(binding.value) : null,
      showWarning: !binding.modifiers.silent, // 是否显示警告
      realTime: !binding.modifiers.noRealtime, // 是否实时过滤
      ...binding.value
    }

    // 存储配置到元素
    el._inputFilterConfig = config

    // 添加事件监听器
    addInputFilterListeners(el, config)
  },

  update(el, binding) {
    // 更新配置
    const config = {
      mode: binding.arg || 'basic',
      maxLength: binding.modifiers.maxLength ? parseInt(binding.value) : null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
  },

  unbind(el) {
    // 移除事件监听器
    removeInputFilterListeners(el)
  }
}

/**
 * 添加输入过滤监听器
 */
function addInputFilterListeners(el, config) {
  // 输入事件
  el.addEventListener('input', (event) => {
    handleInput(event, config)
  })

  // 粘贴事件
  el.addEventListener('paste', (event) => {
    handlePaste(event, config)
  })

  // 失焦事件
  el.addEventListener('blur', (event) => {
    handleBlur(event, config)
  })

  // 标记已添加监听器
  el.setAttribute('data-input-filter', 'true')
}

/**
 * 移除输入过滤监听器
 */
function removeInputFilterListeners(el) {
  el.removeAttribute('data-input-filter')
  // 注意：这里简化处理，实际项目中可能需要更精确的事件移除
}

/**
 * 处理输入事件
 */
function handleInput(event, config) {
  if (!config.realTime) return

  const target = event.target
  const value = target.value

  if (!value) return

  // 检查输入安全性
  if (!isInputSafe(value)) {
    if (config.showWarning) {
      showWarning('输入包含危险内容，已自动过滤')
    }
    target.value = ''
    return
  }

  // 过滤输入
  const filteredValue = filterInputValue(value, config.mode)

  // 检查长度限制
  if (config.maxLength && filteredValue.length > config.maxLength) {
    if (config.showWarning) {
      showWarning(`输入内容不能超过${config.maxLength}个字符`)
    }
    target.value = filteredValue.substring(0, config.maxLength)
    return
  }

  // 更新值
  if (filteredValue !== value) {
    target.value = filteredValue
    if (config.showWarning) {
      showWarning('输入内容已自动过滤')
    }
  }
}

/**
 * 处理粘贴事件
 */
function handlePaste(event, config) {
  const target = event.target
  const clipboardData = event.clipboardData || window.clipboardData
  const pastedText = clipboardData.getData('text')

  if (!pastedText) return

  // 检查粘贴内容安全性
  if (!isInputSafe(pastedText)) {
    event.preventDefault()
    if (config.showWarning) {
      showWarning('粘贴内容包含危险内容，已阻止')
    }
    return
  }

  // 过滤粘贴内容
  const filteredText = filterInputValue(pastedText, config.mode)

  // 检查长度限制
  if (config.maxLength) {
    const currentLength = target.value.length
    const selectionLength = target.selectionEnd - target.selectionStart
    const newLength = currentLength - selectionLength + filteredText.length

    if (newLength > config.maxLength) {
      event.preventDefault()
      if (config.showWarning) {
        showWarning(`粘贴后内容将超过${config.maxLength}个字符限制`)
      }
      return
    }
  }

  // 如果内容发生变化，阻止默认粘贴并使用过滤后的内容
  if (filteredText !== pastedText) {
    event.preventDefault()
    const start = target.selectionStart
    const end = target.selectionEnd
    const currentValue = target.value
    target.value = currentValue.substring(0, start) + filteredText + currentValue.substring(end)
    target.selectionStart = target.selectionEnd = start + filteredText.length

    if (config.showWarning) {
      showWarning('粘贴内容已自动过滤')
    }
  }
}

/**
 * 处理失焦事件
 */
function handleBlur(event, config) {
  const target = event.target
  const value = target.value

  if (!value) return

  // 最终过滤
  const filteredValue = filterInputValue(value, config.mode)

  if (filteredValue !== value) {
    target.value = filteredValue
    if (config.showWarning) {
      showWarning('输入内容已自动过滤')
    }
  }
}

/**
 * 显示警告信息
 */
function showWarning(message) {
  console.warn('输入过滤警告:', message)
}

/**
 * 富文本过滤指令
 */
export const richTextFilter = {
  bind(el, binding) {
    const config = {
      mode: 'rich',
      allowedTags: (binding.value && binding.value.allowedTags) || ['p', 'br', 'b', 'i', 'u', 'strong', 'em'],
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
    addInputFilterListeners(el, config)
  },

  update(el, binding) {
    const config = {
      mode: 'rich',
      allowedTags: (binding.value && binding.value.allowedTags) || ['p', 'br', 'b', 'i', 'u', 'strong', 'em'],
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
  },

  unbind(el) {
    removeInputFilterListeners(el)
  }
}

/**
 * 严格过滤指令
 */
export const strictFilter = {
  bind(el, binding) {
    const config = {
      mode: 'strict',
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      removeSpecialChars: (binding.value && binding.value.removeSpecialChars) || false,
      allowedChars: (binding.value && binding.value.allowedChars) || /[\u4e00-\u9fa5a-zA-Z0-9\s\-_.,!?]/,
      ...binding.value
    }

    el._inputFilterConfig = config
    addInputFilterListeners(el, config)
  },

  update(el, binding) {
    const config = {
      mode: 'strict',
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      removeSpecialChars: (binding.value && binding.value.removeSpecialChars) || false,
      allowedChars: (binding.value && binding.value.allowedChars) || /[\u4e00-\u9fa5a-zA-Z0-9\s\-_.,!?]/,
      ...binding.value
    }

    el._inputFilterConfig = config
  },

  unbind(el) {
    removeInputFilterListeners(el)
  }
}

/**
 * 安全输入指令
 */
export const safeInput = {
  bind(el, binding) {
    const config = {
      mode: 'basic',
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
    addInputFilterListeners(el, config)
  },

  update(el, binding) {
    const config = {
      mode: 'basic',
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
  },

  unbind(el) {
    removeInputFilterListeners(el)
  }
}

/**
 * 自定义过滤指令
 */
export const customFilter = {
  bind(el, binding) {
    const config = {
      mode: (binding.value && binding.value.mode) || 'basic',
      customFilter: (binding.value && binding.value.customFilter) || null,
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
    addInputFilterListeners(el, config)
  },

  update(el, binding) {
    const config = {
      mode: (binding.value && binding.value.mode) || 'basic',
      customFilter: (binding.value && binding.value.customFilter) || null,
      maxLength: (binding.value && binding.value.maxLength) || null,
      showWarning: !binding.modifiers.silent,
      realTime: !binding.modifiers.noRealtime,
      ...binding.value
    }

    el._inputFilterConfig = config
  },

  unbind(el) {
    removeInputFilterListeners(el)
  }
}

/**
 * 修改处理输入函数以支持自定义过滤
 */
function handleInputWithCustomFilter(event, config) {
  if (!config.realTime) return

  const target = event.target
  const value = target.value

  if (!value) return

  // 检查输入安全性
  if (!isInputSafe(value)) {
    if (config.showWarning) {
      showWarning('输入包含危险内容，已自动过滤')
    }
    target.value = ''
    return
  }

  // 使用自定义过滤函数或默认过滤
  let filteredValue
  if (config.customFilter && typeof config.customFilter === 'function') {
    filteredValue = config.customFilter(value)
  } else {
    filteredValue = filterInputValue(value, config.mode)
  }

  // 检查长度限制
  if (config.maxLength && filteredValue.length > config.maxLength) {
    if (config.showWarning) {
      showWarning(`输入内容不能超过${config.maxLength}个字符`)
    }
    target.value = filteredValue.substring(0, config.maxLength)
    return
  }

  // 更新值
  if (filteredValue !== value) {
    target.value = filteredValue
    if (config.showWarning) {
      showWarning('输入内容已自动过滤')
    }
  }
}

// 为自定义过滤指令使用特殊的处理函数
customFilter.bind = function(el, binding) {
  const config = {
    mode: (binding.value && binding.value.mode) || 'basic',
    customFilter: (binding.value && binding.value.customFilter) || null,
    maxLength: (binding.value && binding.value.maxLength) || null,
    showWarning: !binding.modifiers.silent,
    realTime: !binding.modifiers.noRealtime,
    ...binding.value
  }

  el._inputFilterConfig = config
  addCustomInputFilterListeners(el, config)
}

function addCustomInputFilterListeners(el, config) {
  el.addEventListener('input', (event) => {
    handleInputWithCustomFilter(event, config)
  })

  el.addEventListener('paste', (event) => {
    handlePaste(event, config)
  })

  el.addEventListener('blur', (event) => {
    handleBlur(event, config)
  })

  el.setAttribute('data-input-filter', 'true')
}

/**
 * 导出所有指令
 */
export default {
  inputFilter,
  richTextFilter,
  strictFilter,
  safeInput,
  customFilter
}

/**
 * 指令使用示例：
 *
 * <!-- 基础过滤 -->
 * <input v-input-filter="basic" />
 *
 * <!-- 富文本过滤 -->
 * <textarea v-rich-text-filter="{ allowedTags: ['p', 'br', 'b'] }" />
 *
 * <!-- 严格过滤 -->
 * <input v-strict-filter="{ maxLength: 50 }" />
 *
 * <!-- 安全输入 -->
 * <input v-safe-input="{ maxLength: 100 }" />
 *
 * <!-- 自定义过滤 -->
 * <input v-custom-filter="{
 *   customFilter: (value) => value.replace(/[^a-zA-Z0-9]/g, ''),
 *   maxLength: 20
 * }" />
 *
 * <!-- 静默模式（不显示警告） -->
 * <input v-input-filter.silent="basic" />
 *
 * <!-- 非实时模式（只在失焦时过滤） -->
 * <input v-input-filter.no-realtime="basic" />
 */
