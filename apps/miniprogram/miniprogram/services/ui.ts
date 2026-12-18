/**
 * Small promise wrappers over WeChat's toast and modal.
 */

export function toast(message: string): void {
  wx.showToast({ title: message, icon: 'none', duration: 2500, fail: () => undefined })
}

export interface ConfirmOptions {
  readonly title: string
  readonly content: string
  readonly confirmText?: string
  readonly cancelText?: string
  readonly destructive?: boolean
}

/** Resolves true for confirm, false for cancel or a dismissed dialog. */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    wx.showModal({
      title: options.title,
      content: options.content,
      confirmText: options.confirmText ?? '确定',
      cancelText: options.cancelText ?? '取消',
      ...(options.destructive === true ? { confirmColor: '#9c3426' } : {}),
      success: (result) => resolve(result.confirm),
      fail: () => resolve(false),
    })
  })
}

/** WeChat keeps at most 10 pages; from this depth a page replaces the current one. */
const PAGE_STACK_REPLACE_DEPTH = 9

/**
 * Opens a page, replacing the current one once the stack is nearly full:
 * screens that link to each other (单词详情 ↔ 查询记录) can be chained
 * without the 11th tap failing silently.
 */
export function openPage(url: string): void {
  if (getCurrentPages().length >= PAGE_STACK_REPLACE_DEPTH) {
    wx.redirectTo({ url, fail: () => undefined })
    return
  }
  wx.navigateTo({ url, fail: () => undefined })
}
