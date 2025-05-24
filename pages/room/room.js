const { request } = require("../../utils/request");
Page({
  data: {
    rooms: [], // 初始为空数组，将从后端获取数据
    isLoading: true, // 加载状态
    showPasswordDialog: false, // 是否显示密码输入弹窗
    currentRoomId: null, // 当前选中的房间ID
    passwordInput: '' // 用户输入的密码
  },

  onLoad() {
    this.fetchActiveRooms();
  },

  // 从后端获取活跃房间(status=1)
  fetchActiveRooms() {
    this.setData({ isLoading: true });
    
    request("http://10.27.217.228:8081/room/get-active-rooms", {})
      .then(res => {
        console.log(res)
        if (res.statusCode === 200) {
          this.setData({
            rooms: res.data.map(room => ({
              roomId: room.groupId,
              roomName: room.groupName,
              hasPassword: room.hasPasswd === 1
            })),
            isLoading: false
          });
        }
      })
      .catch(err => {
        console.error("获取房间列表失败:", err);
        this.setData({ isLoading: false });
        wx.showToast({
          title: '获取房间失败',
          icon: 'none'
        });
      });
  },

  // 点击房间列表项
  handleRoomItemTap(e) {
    const { roomid, haspassword } = e.currentTarget.dataset;
    console.log("获得房间号",roomid)
    this.setData({
      currentRoomId: roomid
    });
    
    if (haspassword) {
      // 有密码，显示密码输入弹窗
      this.setData({
        showPasswordDialog: true,
        passwordInput: ''
      });
    } else {
      // 无密码，直接加入
      this.joinRoomProcess();
    }
  },

  // 密码输入处理
  handlePasswordInput(e) {
    this.setData({
      passwordInput: e.detail.value
    });
  },

  // 密码弹窗确认
  confirmPassword() {
    const { currentRoomId, passwordInput } = this.data;
    console.log("要验证的是",{
      groupId: currentRoomId,
      passwd: passwordInput
    })
    
    // 验证密码
    request("http://10.27.217.228:8081/room/verify-room-password", {
      groupId: currentRoomId,
      passwd: passwordInput
    }, "POST")
      .then(res => {
        if (res.statusCode === 200 && res.data === true) {
          // 密码正确
          this.setData({
            showPasswordDialog: false
          });
          this.joinRoomProcess();
        } else {
          wx.showToast({
            title: '密码错误',
            icon: 'none'
          });
        }
      })
      .catch(err => {
        console.error("验证密码失败:", err);
        wx.showToast({
          title: '验证密码失败',
          icon: 'none'
        });
      });
  },

  // 密码弹窗取消
  cancelPassword() {
    this.setData({
      showPasswordDialog: false,
      currentRoomId: null,
      passwordInput: ''
    });
  },

  // 加入房间的完整流程
  joinRoomProcess() {
    const currentRoomId = this.data.currentRoomId;
    console.log("加入房间号", currentRoomId);
    
    // 将整个流程连接成一个Promise链
    request("http://10.27.217.228:8081/room/full-room", currentRoomId, "POST")
      .then(res => {
        if (res.data) {
          console.log("房间已经满了");
          wx.showToast({ title: '房间已经满了', icon: 'none' });
          throw new Error('ROOM_FULL');
        }
        // 返回下一个Promise，连接链条
        return request("http://10.27.217.228:8081/room/get-room", currentRoomId, "POST");
      })
      .then(res => {
        // 获取完整房间信息
        const roomData = res.data;
        console.log('完整房间信息:', roomData);
        
        // 存储roomData
        wx.setStorageSync('roomData', roomData);
        
        // 获取用户信息
        const loginInfo = wx.getStorageSync('loginInfo');
        const userInfo = wx.getStorageSync('userInfo');
        if (!loginInfo || !userInfo) {
          wx.showToast({ title: '未登录或用户信息缺失', icon: 'none' });
          throw new Error('USER_INFO_MISSING');
        }
  
        // 返回位置获取Promise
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
          roomId: roomData.groupId,
          stillIn: 1,
          memberLatitude: locationRes.latitude,
          memberLongitude: locationRes.longitude,
          avatarUrl: userInfo.avatarUrl,
          nickname: userInfo.nickName
        };
        console.log("发送的成员信息:", member_data);
    
        // 返回成员更新请求
        return request("http://10.27.217.228:8081/room/update-room-member", member_data, "POST");
      })
      .then(() => {
        wx.showToast({ title: '加入成功', icon: 'success' });
        setTimeout(() => {
          wx.navigateTo({ url: '../share-map/share-map' });
        }, 1500);
      })
      .catch(err => {
        if (err.message === 'ROOM_FULL') {
          // 房间已满的错误已经处理过，不再重复提示
          return;
        }
        console.error("加入房间失败:", err);
        wx.showToast({
          title: err.message === 'USER_INFO_MISSING' 
            ? '未登录或用户信息缺失' 
            : '加入房间失败',
          icon: 'none'
        });
      });
  },

  createRoom() {
    wx.navigateTo({
      url: '../createRoom/createRoom' // 跳转到输入房间信息的页面
    });
  },

  joinRoom() {
    wx.navigateTo({
      url: '../joinRoom/joinRoom' 
    });
  },

  navigateTo() {
    wx.showToast({
      title: '导航功能未实现',
      icon: 'none'
    });
  }
});