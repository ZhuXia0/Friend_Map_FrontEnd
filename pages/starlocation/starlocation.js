const { request } = require("../../utils/request");

Page({
  data: {
    starLocations: [], // 收藏地点列表
    isLoading: true   // 加载状态
  },

  onLoad: function() {
    this.fetchStarLocations()
  },

  // 获取收藏地点
  fetchStarLocations: function() {
    const openid = wx.getStorageSync('loginInfo').openid // 从本地存储获取
    console.log("发送",openid)
    request("http://10.27.217.228:8081/weixin/get-star-locations",  { openid: openid }, "POST").then((res) => {
        if (res.statusCode === 200) {
          console.log("获取到的收藏",res)
          this.setData({
            starLocations: res.data,
            isLoading: false
          })
        }
      })
      
    
  },
  // 取消收藏
  cancelStar: function(e) {
    const id = e.currentTarget.dataset.id;
    const that = this;
    
    wx.showModal({
      title: '提示',
      content: '确定要取消收藏吗？',
      success(res) {
        if (res.confirm) {
          request(
            "http://10.27.217.228:8081/weixin/cancel-star",
             {id:id} ,
            "POST"
          ).then(res => {
            wx.showToast({ title: '已取消收藏', icon: 'success' });
            that.fetchStarLocations(); // 刷新列表
          });
        }
      }
    });
  },

  // 跳转到地点详情
  navigateToDetail: function(e) {
    const location = e.currentTarget.dataset.location
    wx.openLocation({
      latitude: parseFloat(location.split(',')[1]),
      longitude: parseFloat(location.split(',')[0]),
      name: e.currentTarget.dataset.name
    })
  }
})