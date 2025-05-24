
const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'
var amapFile = require('../../libs/amap-wx.130.js')
Page({

  data: {
    userInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '',
    }, // 用户信息
    key:'',
    openid: '' ,   // 用户的openid
    showParkingModal: false,
    showWeatherModal: false,
    weatherData: {},
//下面是我的位置
    showLocationModal: false,
    locationData: {
      address: '',
      province: '',
      city: '',
      district: '',
      street: '',
      streetNumber: ''
    },
//静态地图
    staticMapUrl: '', // 静态地图URL
    showStaticMapModal: false ,// 是否显示静态地图弹窗
    markers: [],
    amapKey: '844b60592ebc8a119e4b492a435a33a2', // 替换为你的高德地图key
    
    currentLocation: null,
    mapScale: 15, // 默认缩放级别
  
    staticMapWidth: 300, // 静态地图宽度
    staticMapHeight: 200, // 静态地图高度
    isLoading: false
  },

  onLoad: function () {
    wx.getStorage({
      key: "loginInfo",
      encrypt: false,
      success: (res) => {
        const loginInfo = res.data;
        console.log("读取的登录信息", loginInfo);
        // 在这里可以使用 loginInfo 中的 openid 或其他信息
        this.setData({
          openid: loginInfo.openid
        });
      }
    })
    wx.getStorage({
      key:'userInfo',
      success: (res) => {
        const user = res.data;
        console.log("读取的昵称头像", user);
        this.setData({
          userInfo:user
        });
      }
    })   
    
  },
  getNavigationRecord:function () {
    wx.navigateTo({
      url: '/pages/record-navigation/record-navigation',
    })
  },
  getRoomHistory:function () {
    wx.navigateTo({
      url: '/pages/RoomHistory/RoomHistory',
    })
  },
  getStarLocation:function () {
    wx.navigateTo({
      url: '/pages/starlocation/starlocation',
    })
  },
  navigateToEditProfile: function () {
    wx.navigateTo({
      url: '/pages/edit-profile/edit-profile',
    })
  },

  // 获取用户信息
  getUserProfile: function () {
    wx.getUserProfile({
      desc: '用于完善用户资料', // 声明获取用户信息的用途
      success: (res) => {
        console.log('用户信息:', res.userInfo);
        this.setData({
          userInfo: res.userInfo,
        });
      },
      fail: (err) => {
        console.error('获取用户信息失败', err);
        wx.showToast({
          title: '请授权获取用户信息',
          icon: 'none'
        });
      }
    });
  },
  more(){
    wx.showToast({ title: '作者正在开发中...',  icon: 'none'});
  },
  locationShare(){
    wx.switchTab({
      url: '../room/room',
    })
  },
//key:844b60592ebc8a119e4b492a435a33a2
// 获取地理位置并查询天气
getWeatherByLocation() {
  wx.showLoading({
    title: '获取天气中...',
    mask: true
  });

  wx.getLocation({
    type: 'gcj02', // 高德地图使用的坐标系
    success: (res) => {
      console.log("现在位置：", res);
      const myAmapFun = new amapFile.AMapWX({
        key: '844b60592ebc8a119e4b492a435a33a2'
      });
      
      myAmapFun.getWeather({
        success: (data) => {
          console.log("天气数据：", data);
          wx.hideLoading();
          this.setData({
            weatherData: data,
            showWeatherModal: true
          });
        },
        fail: (info) => {
          console.log("获取天气失败：", info);
          wx.hideLoading();
          wx.showToast({
            title: '获取天气失败',
            icon: 'none'
          });
        }
      });
    },
    fail: (err) => {
      wx.hideLoading();
      wx.showToast({
        title: '获取位置失败',
        icon: 'none'
      });
    }
  });
},

// 关闭弹窗
closeWeatherModal() {
  this.setData({
    showWeatherModal: false
  });
},


  // 获取当前位置信息
getMyLocation() {
  wx.showLoading({
    title: '定位中...',
    mask: true
  });

  wx.getLocation({
    type: 'gcj02',
    success: (res) => {
      const myAmapFun = new amapFile.AMapWX({
        key: '844b60592ebc8a119e4b492a435a33a2'
      });
      
      myAmapFun.getRegeo({
        location: `${res.longitude},${res.latitude}`,
        success: (data) => {
          wx.hideLoading();
          this.processLocationData(data[0]);
        },
        fail: (err) => {
          wx.hideLoading();
          wx.showToast({
            title: '获取位置信息失败',
            icon: 'none'
          });
        }
      });
    },
    fail: (err) => {
      wx.hideLoading();
      wx.showToast({
        title: '获取位置失败',
        icon: 'none'
      });
    }
  });
},

// 处理位置数据
processLocationData(data) {
  console.log('位置信息',data)
  this.setData({
    locationData: {
      address: data.name || '未知地址',
      province: data.regeocodeData.addressComponent.province || '',
      city: data.regeocodeData.addressComponent.city || '',
      district: data.regeocodeData.addressComponent.district || '',
      street: data.regeocodeData.addressComponent.streetNumber.street || '',
      streetNumber: data.regeocodeData.addressComponent.streetNumber.number || ''
    },
    showLocationModal: true
  });
},

// 关闭弹窗
closeLocationModal() {
  this.setData({
    showLocationModal: false
  });
},
view3DLocation()
{
  this.closeLocationModal()
  wx.switchTab({
    url: '../firstpage/firstpage',
  })
},
// 打开停车缴费弹窗
openParkingPayment: function() {
  this.setData({
    showParkingModal: true
  });
},

// 关闭停车缴费弹窗
closeParkingModal: function() {
  this.setData({
    showParkingModal: false
  });
},

// 扫一扫缴费
scanToPay: function() {
  wx.scanCode({
    scanType: ['qrCode'], // 指定仅扫描二维码
    success: (res) => {
      console.log('扫码结果:', res);
      // 处理扫码结果
      wx.showToast({
        title: '扫码成功',
        icon: 'success'
      });
    },
    fail: (err) => {
      console.error('扫码失败:', err);
      wx.showToast({
        title: '扫码失败',
        icon: 'none'
      });
    }
  });
  this.closeParkingModal();
},

// 打开其他小程序缴费
openMiniProgram: function() {
  wx.navigateToMiniProgram({//暂时没有合作的app
    appId: 'wx5bc2ac602a747594',
    path: 'pages/route/route?type=drive&from=当前位置&to=北京西站',
    success(res) {
      console.log('打开小程序成功', res);
    },
    fail(err) {
      console.error('打开小程序失败', err);
      wx.showToast({
        title: '打开小程序失败',
        icon: 'none'
      });
    }
  });
  this.closeParkingModal();
},
//关于功能
goToAboutPage: function() {
  wx.navigateTo({
    url: '/pages/about/about'
  })
},

goToFeedbackPage:function() {
  wx.navigateTo({
    url: '/pages/feedback/feedback'
  })

},
goToSettingsPage:function() {
  wx.navigateTo({
    url: '/pages/settings/settings'
  });
},


// 打开静态地图弹窗
getStaticMap() {
  this.setData({
    showStaticMapModal: true
  });
  this.getCurrentLocation();
},

// 获取当前位置
getCurrentLocation() {
  wx.getLocation({
    type: 'gcj02', // 高德地图坐标系
    success: (res) => {
      const { latitude, longitude } = res;
      this.setData({
        currentLocation: {
          latitude,
          longitude,
        },
        markers: [{
          id: 0,
          latitude,
          longitude,
          iconPath: '../images/location.png',
          width: 30,
          height: 30
        }]
      });
      
      // 获取详细地址信息
      this.reverseGeocode(latitude, longitude);
    },
    fail: (err) => {
      console.error('获取位置失败', err);
      wx.showToast({
        title: '获取位置失败',
        icon: 'none'
      });
    }
  });
},

// 高德地图逆地理编码
reverseGeocode(latitude, longitude) {
  wx.request({
    url: `https://restapi.amap.com/v3/geocode/regeo?key=${this.data.amapKey}&location=${longitude},${latitude}`,
    success: (res) => {
      if (res.data.status === '1') {
        const address = res.data.regeocode.formatted_address;
        const { province, city, district, township, streetNumber } = res.data.regeocode.addressComponent;
        
        this.setData({
          'currentLocation.address': address,
          'currentLocation.province': province,
          'currentLocation.city': city,
          'currentLocation.district': district,
          'currentLocation.street': township,
          'currentLocation.streetNumber': streetNumber.street + streetNumber.number
        });
      }
    },
    fail: (err) => {
      console.error('获取地址失败', err);
    }
  });
},

// 刷新位置
refreshLocation() {
  this.getCurrentLocation();
},

// 放大
zoomIn() {
  if (this.data.mapScale < 18) {
    this.setData({
      mapScale: this.data.mapScale + 1
    });
  }
},

// 缩小
zoomOut() {
  if (this.data.mapScale > 3) {
    this.setData({
      mapScale: this.data.mapScale - 1
    });
  }
},

// 保存静态地图图片
saveStaticMap() {
  const { longitude, latitude } = this.data.currentLocation;
  const scale = this.data.mapScale;
  const size = '750*400'; // 图片尺寸
  const that = this;
  
  // 使用高德地图SDK方法生成静态地图
  const myAmapFun = new amapFile.AMapWX({key: this.data.amapKey});
  
  myAmapFun.getStaticmap({
    location: `${longitude},${latitude}`,
    zoom: scale,
    size: size,
    scale: 2, // 高清图
    markers: `mid,,:${longitude},${latitude}`,
    success: function(data) {
      wx.downloadFile({
        url: data.url,
        success: (res) => {
          if (res.statusCode === 200) {
            wx.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => {
                wx.showToast({
                  title: '保存成功',
                  icon: 'success'
                });
              },
              fail: (err) => {
                console.error('保存失败', err);
                wx.showToast({
                  title: '保存失败',
                  icon: 'none'
                });
              }
            });
          }
        },
        fail: (err) => {
          console.error('下载地图失败', err);
          wx.showToast({
            title: '下载地图失败',
            icon: 'none'
          });
        }
      });
    },
    fail: function(info) {
      console.error('获取静态地图失败', info);
      wx.showToast({
        title: '获取地图失败',
        icon: 'none'
      });
    }
  });
},
// 分享静态地图
shareStaticMap() {
  wx.showToast({
    title: '点击右上角分享',
  })
},

// 关闭静态地图弹窗
closeStaticMapModal() {
  this.setData({
    showStaticMapModal: false
  });
},
  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '静态地图',
      path: '/pages/firstpage/firstpage', 
      imageUrl: '../images/map.png' 
    };
  }
})