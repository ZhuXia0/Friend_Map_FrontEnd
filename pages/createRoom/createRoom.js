const {request} = require("../../utils/request") 


Page({
  data: {
    peopleOptions: ['2', '4', '6', '8'],
    roomName: '',
    hasPassword: false,
    password: '',
    introduction:'',
    number_people:'',
    creatorId:'',
    latitude: '',
    longitude:''
  },
  // 人数选择变化事件
  onPeopleNumberChange(e) {
    const index = e.detail.value;
    this.setData({
      number_people: this.data.peopleOptions[index]
    });
  },
  onLoad() {
    // 页面加载时从storage读取登录信息
    const loginInfo = wx.getStorageSync('loginInfo');
    console.log('页面加载',loginInfo)
    if (loginInfo) {
      // 将openid赋值给creatorId
      this.setData({
        creatorId: loginInfo.openid
      });
    }
  },


  onRoomNameInput: function(e) {
    this.setData({
      roomName: e.detail.value
    });
  },
  onNumberPeopleInput: function(e) {
 // 只允许输入数字
  const value = e.detail.value.replace(/[^\d]/g, '');
  this.setData({
    number_people: value
   });
  },
  onIntroductionInput: function(e) {
    this.setData({
      introduction: e.detail.value
    });
  },
  onPasswordSwitchChange: function(e) {
    this.setData({
      hasPassword: e.detail.value
    });
  },
  onPasswordInput: function(e) {
    this.setData({
      password: e.detail.value
    });
  },
  onCreateRoom: function() {
    const { roomName, hasPassword, password, introduction, number_people, creatorId } = this.data;
    
    // 1. 先验证输入
    if (!roomName) {
      wx.showToast({ title: '房间名不能为空', icon: 'none' });
      return;
    }
    if (!number_people || parseInt(number_people) <= 0) {
      wx.showToast({ title: '请输入有效人数', icon: 'none' });
      return;
    }
    if (!introduction) {
      wx.showToast({ title: '请输入房间简介', icon: 'none' });
      return;
    }
  
    // 2. 获取位置后再发送请求
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude
        }, () => {
          // 3. setData完成后执行请求
          const data = {
            groupName: this.data.roomName,
            hasPasswd: this.data.hasPassword ? 1 : 0,
            passwd: this.data.hasPassword ? this.data.password : '',
            numberPeople: parseInt(this.data.number_people),
            introduction: this.data.introduction,
            creatorId: this.data.creatorId
          };
  
          // 保存roomRes的引用
          let roomResponse;
          
          request("http://10.27.217.228:8081/room/create-room", data, "POST")
            .then(res => {
              console.log("创建房间响应:", res);
              roomResponse = res; // 保存响应
              wx.setStorage({ key: "roomData", data: res.data });
              
              // 返回获取用户信息的Promise
              return new Promise((resolve, reject) => {
                wx.getStorage({
                  key: "userInfo",
                  success: (storageRes) => resolve(storageRes.data),
                  fail: reject
                });
              });
            })
            .then(userInfo => {
              // 更新房间成员
              const member_data = {
                memberId: this.data.creatorId,
                roomId: roomResponse.data.groupId, // 使用保存的响应
                stillIn: 1,
                memberLatitude: this.data.latitude,
                memberLongitude: this.data.longitude,
                avatarUrl: userInfo.avatarUrl,
                nickname: userInfo.nickName
              };
              
              console.log("整合后的成员数据:", member_data);
              return request("http://10.27.217.228:8081/room/update-room-member", member_data, "POST");
            })
            .then(() => {
              // 再次获取用户信息用于记录
              return new Promise((resolve, reject) => {
                wx.getStorage({
                  key: "userInfo",
                  success: (storageRes) => resolve({
                    userInfo: storageRes.data,
                    roomId: roomResponse.data.groupId // 传递roomId
                  }),
                  fail: reject
                });
              });
            })
            .then(({userInfo, roomId}) => {
              // 记录房间成员信息
              const recordData = {
                groupId: roomId,
                memberId: this.data.creatorId,
                nickname: userInfo.nickName,
                numberPeople: parseInt(this.data.number_people),
                introduction: this.data.introduction,
                groupName: this.data.roomName
              };
              return request("http://10.27.217.228:8081/room/record-room-member", recordData, "POST");
            })
            .then(() => {
              wx.showToast({ title: '房间创建成功', icon: 'success' });
              setTimeout(() => {
                wx.navigateTo({ url: '../share-map/share-map' });
              }, 2000);
            })
            .catch(err => {
              console.error("请求失败:", err);
              wx.showToast({ title: '创建房间失败', icon: 'none' });
            });
        });
      },
      fail: (err) => {
        console.error("获取位置失败:", err);
        wx.showToast({ title: '获取位置失败', icon: 'none' });
      }
    });
  }
});