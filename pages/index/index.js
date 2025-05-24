// index.js


const {request} = require("../../utils/request") 

const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

Page({
  data: {
    userInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '',
      openid:'',
    },
    

    hasUserInfo: false,
    canIUseGetUserProfile: wx.canIUse('getUserProfile'),
    canIUseNicknameComp: wx.canIUse('input.type.nickname'),
  },
  onLoad: function() {
    wx.hideTabBar();
  },
  handleLogin: function() {
    const { nickName, avatarUrl } = this.data.userInfo;
 
    // 检查昵称和头像是否填写
    if (!nickName || avatarUrl === defaultAvatarUrl) {
      wx.showToast({
        title: '请填写昵称并选择头像',
        icon: 'none',
      });
      return; // 阻止后续代码执行
    }
    wx.login({
      success: (res) => {
        console.log(res);
        //登录码
        let code =res.code;
        //这里登录之后直接将openid存储数据库就行
        request("http://10.27.217.228:8081/weixin/sessionId/"+code).then(res=>{
          console.log(res);
          if(Object.is(200,res.statusCode))
          {
            console.log(res.data);
            // 1. 从响应数据中提取 openid
          const openid = res.data.openid; // 假设后端返回的数据结构是 { openid: "xxx" }
          
          // 2. 更新 userInfo 对象（创建新对象避免直接修改原数据）
          const newUserInfo = {
            ...this.data.userInfo,
            openid: openid // 将 openid 注入到 userInfo
          };
          
          // 3. 更新页面数据（触发视图层更新）
          this.setData({
            userInfo: newUserInfo,
            hasUserInfo: true // 如果需要同步更新用户状态
          });
          wx.setStorage({
            key:"userInfo",
            data:newUserInfo,
          });
          request("http://10.27.217.228:8081/weixin/init",newUserInfo,"POST")
            //存储到本地
            wx.setStorage({
              key:"loginInfo",
              data:res.data,
              encrypt:false
            });
            
          }
          else{
            wx.showToast({
              title: '登录失败',
            })
          }
        })
        

      },
    });
    console.log(this.data.userInfo);
    //这里加一个当userinfo没有被修改则弹出提示（头像未选择/昵称未取）待填好之后再跳转
    wx.showTabBar();
    wx.switchTab({
      url: '/pages/firstpage/firstpage'
    })
  },
  bindViewTap() {
    wx.navigateTo({
      url: '../logs/logs'
    })
  },
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    const { nickName } = this.data.userInfo
      // 1. 下载头像并转为 Base64
    wx.getFileSystemManager().readFile({
      filePath: avatarUrl, // 微信临时文件路径
      encoding: 'base64', // 指定编码为 Base64
      success: (res) => {
        const base64Data = `data:image/jpeg;base64,${res.data}`; // 拼接完整 Base64 格式
        
        // 2. 更新 userInfo
        this.setData({
          "userInfo.avatarUrl": base64Data, // 替换为 Base64
          hasUserInfo: nickName && base64Data && base64Data !== defaultAvatarUrl,
        });
      },
      fail: (err) => {
        console.error("头像转 Base64 失败:", err);
        wx.showToast({ title: '头像处理失败', icon: 'none' });
      }
    });
    },
    onInputChange(e) {
      const nickName = e.detail.value
      const { avatarUrl } = this.data.userInfo
      this.setData({
        "userInfo.nickName": nickName,
        hasUserInfo: nickName && avatarUrl && avatarUrl !== defaultAvatarUrl,
      })
  },
  getUserProfile(e) {
    // 推荐使用wx.getUserProfile获取用户信息，开发者每次通过该接口获取用户个人信息均需用户确认，开发者妥善保管用户快速填写的头像昵称，避免重复弹窗
    wx.getUserProfile({
      desc: '展示用户信息', // 声明获取用户个人信息后的用途，后续会展示在弹窗中，请谨慎填写
      success: (res) => {
        console.log(res)
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        })
      }
    })
  },
})
