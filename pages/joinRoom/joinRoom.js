const { request } = require("../../utils/request");

Page({
  data: {
    roomCode: ''
  },

  onCodeInput: function(e) {
    this.setData({
      roomCode: e.detail.value
    });
  },

  onJoinRoom: function() {
    const { roomCode } = this.data;


    if (!roomCode) {
      wx.showToast({ title: '房间邀请码不能为空', icon: 'none' });
      return;
    }
  
    wx.showToast({ title: '正在加入房间...', icon: 'loading' });
  
    // 第一步：验证房间是否存在并获取roomId
    request("http://10.27.217.228:8081/room/join-room", roomCode, "POST")
      .then(res => {
        console.log("检测邀请码结果：",res)
        if (res.data === 0) {
          wx.showToast({ title: '房间不存在', icon: 'none' });
          return;
        }

        // 获取返回的roomId
        const roomId = res.data;
        console.log('获取到的roomId:', roomId);
        request("http://10.27.217.228:8081/room/full-room",roomId, "POST")
        .then(res => {
          if (res.data) {
            wx.showToast({ title: '房间已经满了', icon: 'none' });
            return;
          }
        })
        // 第二步：获取完整房间信息
        request("http://10.27.217.228:8081/room/get-room", roomId, "POST")
        .then(res => {
          // 获取完整房间信息
          const roomData = res.data;
          console.log('完整房间信息:', roomData);
          
          // 存储roomData
          wx.setStorageSync('roomData', roomData);
      })
        
        // 获取用户信息
        const loginInfo = wx.getStorageSync('loginInfo');
        const userInfo = wx.getStorageSync('userInfo');
        if (!loginInfo || !userInfo) {
          wx.showToast({ title: '未登录或用户信息缺失', icon: 'none' });
          return;
        }
  
        // 获取位置信息
        return new Promise((resolve, reject) => {
          wx.getLocation({
            type: 'gcj02',
            success: resolve,
            fail: reject
          });
        });
      })
      .then(locationRes => {
        // 组装成员数据
        const roomData = wx.getStorageSync('roomData');
        const loginInfo = wx.getStorageSync('loginInfo');
        const userInfo = wx.getStorageSync('userInfo');
        
        const member_data = {
          memberId: loginInfo.openid,
          roomId: roomData.groupId, // 从完整房间信息中获取roomId
          stillIn: 1,
          memberLatitude: locationRes.latitude,
          memberLongitude: locationRes.longitude,
          avatarUrl: userInfo.avatarUrl,
          nickname: userInfo.nickName
        };
        console.log("发送的成员信息:", member_data);
  
        // 更新成员信息
        return request("http://10.27.217.228:8081/room/update-room-member", member_data, "POST");
      })
      .then(() => {
        wx.showToast({ title: '加入成功', icon: 'success' });
        setTimeout(() => {
          wx.navigateTo({ url: '../share-map/share-map' });
        }, 1500);
      })
  }
})