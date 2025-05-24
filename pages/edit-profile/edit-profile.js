// edit-profile.js
const {request} = require("../../utils/request") 

const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

Page({
  data: {
    userInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '用户昵称',
      gender: '男',
      province: '山东省',
      city: '济南市',
      country: '中国'
    },
    openid:'',
    region: []
  },

  onLoad() {
    const that = this; // 保存当前页面实例
    // 初始化用户信息,应从服务器获取
    wx.getStorage({
      key: "loginInfo",
      encrypt: false,
      success: (res) => {
        const loginInfo = res.data;
        console.log("读取的登录信息", loginInfo);
        
        // 确保在获取到openid后再发送请求
        that.setData({
          openid: loginInfo.openid
        }, () => {
          // 在setData的回调中发送请求（确保openid已设置）
          that.fetchUserProfile();

        });
      },
      fail: (err) => {
        console.error("获取登录信息失败", err);
      }
    })
  },
  
    // 新增方法：获取用户资料
  fetchUserProfile() {
    const that = this;
    const requestData = this.data.openid
      // 可以添加其他需要传递给后端的参数
    
 
    request("http://10.27.217.228:8081/weixin/edit-profile", requestData, "POST").then(res => {
      console.log("得到后端数据", res);
      // 根据后端返回的数据结构更新页面
      this.setData({
        userInfo:res.data
        
      });
      
    }).catch(err => {
      console.error("请求失败", err);
    });
    
  },



  navigateBack() {
    wx.navigateBack();
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    const { nickName } = this.data.userInfo
    this.setData({
      "userInfo.avatarUrl": avatarUrl,
      hasUserInfo: nickName && avatarUrl && avatarUrl !== defaultAvatarUrl,
    })
  },
  onInputChange(e) {
    const nickName = e.detail.value
    const { avatarUrl } = this.data.userInfo
    this.setData({
      "userInfo.nickName": nickName,
      hasUserInfo: nickName && avatarUrl && avatarUrl !== defaultAvatarUrl,
    })
  },

  onNickNameInput(e) {
    this.setData({
      'userInfo.nickName': e.detail.value
    });
  },

  setGender(e) {
    const gender = e.currentTarget.dataset.gender;
    this.setData({
      'userInfo.gender': gender
    });
  },

  onRegionChange(e) {
    const [province, city] = e.detail.value;
    this.setData({
      region: e.detail.value,
      'userInfo.province': province,
      'userInfo.city': city
    });
  },
  setCountry(e) {
    const country = e.currentTarget.dataset.country;
    this.setData({
      'userInfo.country': country
    });
  },
  backForm() {
    wx.switchTab({ // 替换navigateTo为switchTab
      url: '/pages/mine/mine'
    })
  },
  submitForm() {
    const { nickName, gender,country, province, city } = this.data.userInfo;

    if (!nickName) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }
    if (!gender) {
      wx.showToast({ title: '请选择性别', icon: 'none' });
      return;
    }
    if (!country) {
      wx.showToast({ title: '请选择国家', icon: 'none' });
      return;
    }
    if (!province || !city) {
      wx.showToast({ title: '请选择地区', icon: 'none' });
      return;
    }
    request("http://10.27.217.228:8081/weixin/save-profile", this.data.userInfo, "POST").then(res => {
       
    }).catch(err => {
      console.error("请求失败", err);
    });
    const newUserInfo={
      avatarUrl:this.data.userInfo.avatarUrl,
      nickName:this.data.userInfo.nickName,
      openid:this.data.openid
    }
    wx.setStorage({
      key:"userInfo",
      data:newUserInfo,
    });
    

    wx.showToast({
      title: '保存成功',
      icon: 'success',
      // 可选：确保Toast显示时长 ≥ 延迟时间（若需Toast完全显示完再跳转）
      duration: 1500 // 默认1500ms，这里保持默认即可
    });
     
    // 设置1秒后执行跳转
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/mine/mine'
      });
    }, 1000); // 延迟1000毫秒（1秒）
    
    //一会这里加一个跳转原界面
  }
});