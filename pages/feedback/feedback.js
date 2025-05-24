// pages/feedback/feedback.js
Page({
  data: {
    email: '',
    phone: '',
    content: '',
    images: []
  },

  onLoad: function(options) {
    // 可以在这里初始化一些数据
  },

  // 输入框变化事件
  handleInputChange: function(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({
      [field]: e.detail.value
    });
    
    // 如果是内容输入，更新字数统计
    if (field === 'content') {
      this.setData({
        contentLength: e.detail.value.length
      });
    }
  },

  // 选择图片
  chooseImage: function() {
    const that = this;
    wx.chooseImage({
      count: 3 - that.data.images.length, // 最多选择3张
      sizeType: ['compressed'], // 可以指定是原图还是压缩图，默认二者都有
      sourceType: ['album', 'camera'], // 可以指定来源是相册还是相机，默认二者都有
      success(res) {
        // tempFilePath可以作为img标签的src属性显示图片
        const tempFilePaths = res.tempFilePaths;
        that.setData({
          images: that.data.images.concat(tempFilePaths)
        });
      }
    });
  },

  // 删除图片
  deleteImage: function(e) {
    const { index } = e.currentTarget.dataset;
    const images = this.data.images;
    images.splice(index, 1);
    this.setData({
      images
    });
  },

  // 表单提交
  submitFeedback: function(e) {
    const { email, phone, content } = e.detail.value;
    const images = this.data.images;
    
    // 简单验证
    if (!content) {
      wx.showToast({
        title: '请填写反馈内容',
        icon: 'none'
      });
      return;
    }
    
    if (!email && !phone) {
      wx.showToast({
        title: '请至少填写一种联系方式',
        icon: 'none'
      });
      return;
    }
    
    // 验证邮箱格式
    if (email && !this.validateEmail(email)) {
      wx.showToast({
        title: '邮箱格式不正确',
        icon: 'none'
      });
      return;
    }
    
    // 验证手机号格式
    if (phone && !this.validatePhone(phone)) {
      wx.showToast({
        title: '手机号格式不正确',
        icon: 'none'
      });
      return;
    }
    
    // 显示加载中
    wx.showLoading({
      title: '提交中...',
    });
    
    // 这里应该是上传图片和提交表单的逻辑
    // 模拟网络请求
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '提交成功',
        icon: 'success'
      });
      
      // 清空表单
      this.setData({
        email: '',
        phone: '',
        content: '',
        images: []
      });
      
      // 2秒后返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
    }, 1500);
  },
  
  // 验证邮箱格式
  validateEmail: function(email) {
    const reg = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return reg.test(email);
  },
  
  // 验证手机号格式
  validatePhone: function(phone) {
    const reg = /^1[3-9]\d{9}$/;
    return reg.test(phone);
  }
});