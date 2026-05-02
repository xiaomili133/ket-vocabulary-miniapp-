// 测试题目生成工具

module.exports = {
  // 生成填空题
  generateFillBlank(word) {
    const wordStr = word.word
    const length = wordStr.length

    // 决定隐藏几个字母（隐藏30%-50%的字母）
    const hideCount = Math.max(1, Math.floor(length * 0.4))

    // 随机选择隐藏的位置
    const hidePositions = []
    while (hidePositions.length < hideCount) {
      const pos = Math.floor(Math.random() * length)
      if (!hidePositions.includes(pos)) {
        hidePositions.push(pos)
      }
    }

    // 构建显示数组和答案
    const displayArray = []
    const answers = []
    let answerIndex = 0

    for (let i = 0; i < length; i++) {
      if (hidePositions.includes(i)) {
        displayArray.push({
          char: '_',
          isBlank: true,
          answerIndex: answerIndex
        })
        answers.push(wordStr[i])
        answerIndex++
      } else {
        displayArray.push({
          char: wordStr[i],
          isBlank: false,
          answerIndex: -1
        })
      }
    }

    // 生成干扰字母（随机从答案字母中选取并打乱）
    const distractors = [...answers].sort(() => Math.random() - 0.5)

    // 生成更多干扰字母
    const extraLetters = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(l => !answers.includes(l))
    const extraDistractors = this.shuffleArray(extraLetters).slice(0, 3)

    return {
      type: 'fillBlank',
      word: word,
      display: displayArray,
      answers: answers,
      options: this.shuffleArray([...answers, ...extraDistractors]),
      userAnswer: new Array(answers.length).fill('')
    }
  },

  // 打乱数组
  shuffleArray(array) {
    const newArray = [...array]
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]]
    }
    return newArray
  },

  // 验证填空答案
  validateFillBlank(question) {
    const correct = question.answers.join('').toLowerCase()
    const user = question.userAnswer.join('').toLowerCase()
    return correct === user
  },

  // 生成一组测试题
  generateTest(words) {
    return words.map(word => this.generateFillBlank(word))
  }
}
