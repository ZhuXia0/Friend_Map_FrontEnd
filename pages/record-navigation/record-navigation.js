const { request } = require("../../utils/request");

Page({
  data: {
    navigationRecords: [], // 导航记录列表
    isLoading: true       // 加载状态
  },

  onLoad: function() {
    this.fetchNavigationRecords()
  },

  // 获取导航记录
  fetchNavigationRecords: function() {
    const openid = wx.getStorageSync('loginInfo').openid // 从本地存储获取
    console.log("请求导航记录", openid)
    request("http://10.27.217.228:8081/weixin/get-navigation-records",  openid , "POST").then((res) => {
      if (res.statusCode === 200) {
        console.log("获取到的导航记录", res)
        this.setData({
          navigationRecords: res.data,
          isLoading: false
        })
      }
    })
  },

  // 格式化时间显示
  formatTime: function(timeString) {
    if (!timeString) return '';
    const date = new Date(timeString);
    return `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`;
  },

  // 跳转到地点详情
  navigateToDetail: function(e) {
    const location = e.currentTarget.dataset.location
    wx.openLocation({
      latitude: parseFloat(location.split(',')[1]),
      longitude: parseFloat(location.split(',')[0]),
      name: e.currentTarget.dataset.name,
      address: e.currentTarget.dataset.address
    })
  }
})