/**
 * 输入过滤工具类
 * 用于防止富文本输入攻击、XSS攻击等安全威胁
 * @author chenyu
 * @date 202509
 */

/**
 * 输入过滤配置
 */
const FILTER_CONFIG = {
  // 允许的HTML标签（白名单）
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'br', 'p'],

  // 允许的HTML属性
  ALLOWED_ATTRIBUTES: [],
  // 危险字符模式
  DANGEROUS_PATTERNS: [
    /<script[^>]*>.*?<\/script>/gi,
    /<iframe[^>]*>.*?<\/iframe>/gi,
    /<object[^>]*>.*?<\/object>/gi,
    /<embed[^>]*>.*?<\/embed>/gi,
    /<applet[^>]*>.*?<\/applet>/gi,
    /<form[^>]*>.*?<\/form>/gi,
    /<input[^>]*>/gi,
    /<textarea[^>]*>.*?<\/textarea>/gi,
    /<select[^>]*>.*?<\/select>/gi,
    /<button[^>]*>.*?<\/button>/gi,
    /<link[^>]*>/gi,
    /<meta[^>]*>/gi,
    /<style[^>]*>.*?<\/style>/gi,
    /javascript:/gi,
    /vbscript:/gi,
    /onload\s*=/gi,
    /onerror\s*=/gi,
    /onclick\s*=/gi,
    /onmouseover\s*=/gi,
    /onfocus\s*=/gi,
    /onblur\s*=/gi,
    /onchange\s*=/gi,
    /onsubmit\s*=/gi,
    /onreset\s*=/gi,
    /onselect\s*=/gi,
    /onkeydown\s*=/gi,
    /onkeyup\s*=/gi,
    /onkeypress\s*=/gi,
    /onmousedown\s*=/gi,
    /onmouseup\s*=/gi,
    /onmousemove\s*=/gi,
    /onmouseout\s*=/gi,
    /onmouseenter\s*=/gi,
    /onmouseleave\s*=/gi,
    /ondblclick\s*=/gi,
    /oncontextmenu\s*=/gi,
    /onresize\s*=/gi,
    /onscroll\s*=/gi,
    /onunload\s*=/gi,
    /onbeforeunload\s*=/gi,
    /onabort\s*=/gi,
    /oncanplay\s*=/gi,
    /oncanplaythrough\s*=/gi,
    /ondurationchange\s*=/gi,
    /onemptied\s*=/gi,
    /onended\s*=/gi,
    /onerror\s*=/gi,
    /onloadeddata\s*=/gi,
    /onloadedmetadata\s*=/gi,
    /onloadstart\s*=/gi,
    /onpause\s*=/gi,
    /onplay\s*=/gi,
    /onplaying\s*=/gi,
    /onprogress\s*=/gi,
    /onratechange\s*=/gi,
    /onseeked\s*=/gi,
    /onseeking\s*=/gi,
    /onstalled\s*=/gi,
    /onsuspend\s*=/gi,
    /ontimeupdate\s*=/gi,
    /onvolumechange\s*=/gi,
    /onwaiting\s*=/gi
  ],

  // 富文本标签模式
  RICH_TEXT_PATTERNS: [
    /<[^>]+>/g, // 所有HTML标签
    /&[a-zA-Z0-9#]+;/g, // HTML实体
    /&#\d+;/g, // 数字HTML实体
    /&#x[0-9a-fA-F]+;/g // 十六进制HTML实体
  ]
}

/**
 * 输入过滤类
 */
class InputFilter {
  /**
   * 基础输入过滤 - 移除所有HTML标签和危险内容
   * @param {string} input - 输入内容
   * @param {Object} options - 过滤选项
   * @returns {string} 过滤后的内容
   */
  static basicFilter(input, options = {}) {
    if (!input || typeof input !== 'string') {
      return ''
    }

    let result = input

    // 移除所有HTML标签
    if (options.removeHtmlTags !== false) {
      result = this.removeHtmlTags(result, options.allowedTags)
    }

    // 移除危险模式
    if (options.removeDangerousPatterns !== false) {
      result = this.removeDangerousPatterns(result)
    }

    // 移除HTML实体
    if (options.removeHtmlEntities !== false) {
      result = this.removeHtmlEntities(result)
    }

    // 限制长度
    if (options.maxLength && result.length > options.maxLength) {
      result = result.substring(0, options.maxLength)
    }

    return result.trim()
  }

  /**
   * 富文本输入过滤 - 只允许特定的HTML标签
   * @param {string} input - 输入内容
   * @param {Object} options - 过滤选项
   * @returns {string} 过滤后的内容
   */
  static richTextFilter(input, options = {}) {
    if (!input || typeof input !== 'string') {
      return ''
    }

    let result = input

    // 移除危险模式
    result = this.removeDangerousPatterns(result)

    // 只保留允许的HTML标签
    const allowedTags = options.allowedTags || FILTER_CONFIG.ALLOWED_TAGS
    result = this.keepOnlyAllowedTags(result, allowedTags)

    // 移除所有HTML属性（除非特别允许）
    if (options.removeAttributes !== false) {
      result = this.removeHtmlAttributes(result, options.allowedAttributes)
    }

    // 限制长度
    if (options.maxLength && result.length > options.maxLength) {
      result = result.substring(0, options.maxLength)
    }

    return result.trim()
  }

  /**
   * 严格过滤 - 只允许纯文本
   * @param {string} input - 输入内容
   * @param {Object} options - 过滤选项
   * @returns {string} 过滤后的内容
   */
  static strictFilter(input, options = {}) {
    if (!input || typeof input !== 'string') {
      return ''
    }

    let result = input

    // 移除所有HTML标签
    result = this.removeHtmlTags(result)

    // 移除HTML实体
    result = this.removeHtmlEntities(result)

    // 移除危险模式
    result = this.removeDangerousPatterns(result)

    // 移除特殊字符（可选）
    if (options.removeSpecialChars) {
      result = this.removeSpecialChars(result, options.allowedChars)
    }

    // 限制长度
    if (options.maxLength && result.length > options.maxLength) {
      result = result.substring(0, options.maxLength)
    }

    return result.trim()
  }

  /**
   * 移除HTML标签
   * @param {string} input - 输入内容
   * @param {Array} allowedTags - 允许保留的标签
   * @returns {string} 处理后的内容
   */
  static removeHtmlTags(input, allowedTags = []) {
    if (!input) return ''

    let result = input

    // 如果指定了允许的标签，则只移除不在白名单中的标签
    if (allowedTags.length > 0) {
      const allowedTagsStr = allowedTags.join('|')
      const regex = new RegExp(`<(?!/(?:${allowedTagsStr})(?:\\s|>))[^>]*>`, 'gi')
      result = result.replace(regex, '')
    } else {
      // 移除所有HTML标签
      result = result.replace(/<[^>]*>/g, '')
    }

    return result
  }

  /**
   * 只保留允许的HTML标签
   * @param {string} input - 输入内容
   * @param {Array} allowedTags - 允许的标签列表
   * @returns {string} 处理后的内容
   */
  static keepOnlyAllowedTags(input, allowedTags) {
    if (!input || !allowedTags || allowedTags.length === 0) {
      return input.replace(/<[^>]*>/g, '')
    }

    const allowedTagsStr = allowedTags.join('|')
    const regex = new RegExp(`<(?!/(?:${allowedTagsStr})(?:\\s|>))[^>]*>`, 'gi')
    return input.replace(regex, '')
  }

  /**
   * 移除HTML属性
   * @param {string} input - 输入内容
   * @param {Array} allowedAttributes - 允许保留的属性
   * @returns {string} 处理后的内容
   */
  static removeHtmlAttributes(input, allowedAttributes = []) {
    if (!input) return ''

    let result = input

    // 移除所有属性，只保留标签名
    result = result.replace(/<(\w+)[^>]*>/g, '<$1>')

    return result
  }

  /**
   * 移除HTML实体
   * @param {string} input - 输入内容
   * @returns {string} 处理后的内容
   */
  static removeHtmlEntities(input) {
    if (!input) return ''

    let result = input

    // 移除HTML实体
    result = result.replace(/&[a-zA-Z0-9#]+;/g, '')
    result = result.replace(/&#\d+;/g, '')
    result = result.replace(/&#x[0-9a-fA-F]+;/g, '')

    return result
  }

  /**
   * 移除危险模式
   * @param {string} input - 输入内容
   * @returns {string} 处理后的内容
   */
  static removeDangerousPatterns(input) {
    if (!input) return ''

    let result = input

    // 移除所有危险模式
    FILTER_CONFIG.DANGEROUS_PATTERNS.forEach(pattern => {
      result = result.replace(pattern, '')
    })

    return result
  }

  /**
   * 移除特殊字符
   * @param {string} input - 输入内容
   * @param {string} allowedChars - 允许的字符正则表达式
   * @returns {string} 处理后的内容
   */
  static removeSpecialChars(input, allowedChars = /[\u4e00-\u9fa5a-zA-Z0-9\s]/) {
    if (!input) return ''

    return input.split('').filter(char => allowedChars.test(char)).join('')
  }

  /**
   * 检测是否包含富文本内容
   * @param {string} input - 输入内容
   * @returns {boolean} 是否包含富文本
   */
  static containsRichText(input) {
    if (!input || typeof input !== 'string') {
      return false
    }

    return FILTER_CONFIG.RICH_TEXT_PATTERNS.some(pattern => pattern.test(input))
  }

  /**
   * 检测是否包含危险内容
   * @param {string} input - 输入内容
   * @returns {boolean} 是否包含危险内容
   */
  static containsDangerousContent(input) {
    if (!input || typeof input !== 'string') {
      return false
    }

    return FILTER_CONFIG.DANGEROUS_PATTERNS.some(pattern => pattern.test(input))
  }

  /**
   * 获取过滤统计信息
   * @param {string} originalInput - 原始输入
   * @param {string} filteredInput - 过滤后输入
   * @returns {Object} 统计信息
   */
  static getFilterStats(originalInput, filteredInput) {
    const originalLength = originalInput ? originalInput.length : 0
    const filteredLength = filteredInput ? filteredInput.length : 0
    const removedLength = originalLength - filteredLength

    return {
      originalLength,
      filteredLength,
      removedLength,
      removedPercentage: originalLength > 0 ? (removedLength / originalLength * 100).toFixed(2) : 0,
      containsRichText: this.containsRichText(originalInput),
      containsDangerousContent: this.containsDangerousContent(originalInput)
    }
  }
}

/**
 * 便捷方法 - 基础过滤
 * @param {string} input - 输入内容
 * @param {Object} options - 过滤选项
 * @returns {string} 过滤后的内容
 */
export const filterInput = (input, options = {}) => {
  return InputFilter.basicFilter(input, options)
}

/**
 * 便捷方法 - 富文本过滤
 * @param {string} input - 输入内容
 * @param {Object} options - 过滤选项
 * @returns {string} 过滤后的内容
 */
export const filterRichText = (input, options = {}) => {
  return InputFilter.richTextFilter(input, options)
}

/**
 * 便捷方法 - 严格过滤
 * @param {string} input - 输入内容
 * @param {Object} options - 过滤选项
 * @returns {string} 过滤后的内容
 */
export const filterStrict = (input, options = {}) => {
  return InputFilter.strictFilter(input, options)
}

/**
 * 便捷方法 - 检测富文本
 * @param {string} input - 输入内容
 * @returns {boolean} 是否包含富文本
 */
export const hasRichText = (input) => {
  return InputFilter.containsRichText(input)
}

/**
 * 便捷方法 - 检测危险内容
 * @param {string} input - 输入内容
 * @returns {boolean} 是否包含危险内容
 */
export const hasDangerousContent = (input) => {
  return InputFilter.containsDangerousContent(input)
}

/**
 * 便捷方法 - 获取过滤统计
 * @param {string} originalInput - 原始输入
 * @param {string} filteredInput - 过滤后输入
 * @returns {Object} 统计信息
 */
export const getFilterStats = (originalInput, filteredInput) => {
  return InputFilter.getFilterStats(originalInput, filteredInput)
}

// 导出配置（供高级用户自定义）
export { FILTER_CONFIG }

// 导出主类
export default InputFilter
