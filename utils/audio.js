// 音频播放工具 - 完整版

// 静音提示状态管理
let muteWarningShown = false
let muteWarningTimer = null

module.exports = {
  // 播放单词发音
  playWord(word) {
    if (!word) return

    // 方案1：有道词典
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`

    console.log('[Audio] 播放:', word)

    const audio = wx.createInnerAudioContext()

    // 关键设置：忽略静音开关
    audio.obeyMuteSwitch = false

    // 设置音量
    audio.volume = 1.0

    let hasError = false

    audio.onPlay(() => {
      console.log('[Audio] 开始播放')
      hasError = false
    })

    audio.onError((err) => {
      hasError = true
      console.error('[Audio] 错误:', err)

      // 错误提示 - 静音提示只显示一次，5分钟内不再重复
      if (err.errCode === 10001) {
        if (!muteWarningShown) {
          muteWarningShown = true
          wx.showToast({
            title: '请检查手机是否静音',
            icon: 'none',
            duration: 2000
          })
          // 5分钟后重置提示状态
          if (muteWarningTimer) clearTimeout(muteWarningTimer)
          muteWarningTimer = setTimeout(() => {
            muteWarningShown = false
          }, 5 * 60 * 1000)
        }
      } else {
        // 尝试备用方案
        this.playWithBaidu(word)
      }
    })

    audio.onEnded(() => {
      console.log('[Audio] 播放结束')
      audio.destroy()
    })

    // 设置src并播放
    audio.src = url

    // 延迟一点再播放，确保src设置完成
    setTimeout(() => {
      if (!hasError) {
        audio.play()
      }
    }, 100)

    // 5秒后自动销毁
    setTimeout(() => {
      audio.destroy()
    }, 5000)
  },

  // 备用：百度翻译
  playWithBaidu(word) {
    console.log('[Audio] 尝试百度备用')
    const url = `https://fanyi.baidu.com/gettts?lan=en&text=${encodeURIComponent(word)}&spd=3`

    const audio = wx.createInnerAudioContext()
    audio.obeyMuteSwitch = false
    audio.volume = 1.0

    audio.onError(() => {
      wx.showToast({
        title: '音频加载失败，请检查网络',
        icon: 'none'
      })
    })

    audio.src = url
    setTimeout(() => audio.play(), 100)
    setTimeout(() => audio.destroy(), 5000)
  },

  // 播放成功音效
  playSuccessSound() {
    wx.vibrateShort({ type: 'light' })
  },

  // 播放错误音效
  playErrorSound() {
    wx.vibrateLong()
  },

  // 开始录音
  startRecord(callback) {
    const recorderManager = wx.getRecorderManager()

    recorderManager.onStart(() => {
      console.log('录音开始')
    })

    recorderManager.onStop((res) => {
      console.log('录音结束', res.tempFilePath)
      if (callback) callback(res)
    })

    recorderManager.start({
      duration: 10000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3'
    })
  },

  // 停止录音
  stopRecord() {
    const recorderManager = wx.getRecorderManager()
    recorderManager.stop()
  }
}
