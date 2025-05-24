const { request } = require("../../utils/request");

Page({
  data: {
    roomRecords: [],
    isLoading: true
  },

  onLoad() {
    this.fetchRoomRecords();
  },

  fetchRoomRecords() {
    const openid = wx.getStorageSync('loginInfo').openid;
    this.setData({ isLoading: true });

    request("http://10.27.217.228:8081/room/get-past-rooms",  openid , "POST")
      .then((res) => {
        if (res.statusCode === 200) {
          console.log("得到曾经房间",res)
         
          this.setData({
            roomRecords: res.data,
            isLoading: false
          });
        }
      })
      .catch(err => {
        console.error("获取房间记录失败:", err);
        this.setData({ isLoading: false });
        wx.showToast({ 
          title: '获取记录失败', 
          icon: 'none',
          duration: 2000
        });
      });
  }
});