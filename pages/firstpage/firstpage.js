// pages/firstpage/firstpage.js
var amapFile = require('../../libs/amap-wx.130.js')
var gaode_key = require('../../libs/config');
var markersData = [];
Page({
  data: {
    isNavigating: false,
    city:'',
    city_e:'',
    markers: [],
    latitude: '',
    longitude: '',
    textData: {},
    gaode_type :'car',
    
    latitude_e: '', // 目的地x
    longitude_e: '', // 目的地y
    
    
    polyline: [],
    includePoints: [],
    transits: [], // 公交车信息
    mapEndObj: {}, // 目的地信息
    cost: '',
    distance: '',
    daohang: false,
    mapState: true,

    currentInstruction:''
  },


  makertap: function(e) {
    var id = e.markerId;
    var that = this;
    that.showMarkerInfo(markersData,id);
    that.changeMarkerColor(markersData,id);
  },


  onLoad: function() {
    //得到周边poi
    var that = this;
    var myAmapFun = new amapFile.AMapWX({key:'844b60592ebc8a119e4b492a435a33a2'});
    myAmapFun.getPoiAround({
      iconPathSelected: '../images/marker_ch.png', 
      iconPath: '../images/marker.png', 
      success: function(data){
        markersData = data.markers;
        that.setData({
          markers: markersData
        });
        that.setData({
          latitude_e: markersData[0].latitude
        });
        that.setData({
          longitude_e: markersData[0].longitude
        });
        that.setData({
          city: markersData[0].name
        });
        that.showMarkerInfo(markersData,0);
      },
      fail: function(info){
        wx.showModal({title:info.errMsg})
      }
    })
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude
        });



      }
    })
  },


  getShopRounte() {
    const storedLocation = wx.getStorageSync('selectedPlaceLocation'); // 假设存储了坐标字符串
    
  
    if (storedLocation) {
      console.log('使用存储的坐标进行路线规划');
  
      // 拆分存储的坐标字符串为经度和纬度
      const [longitude, latitude] = storedLocation.split(',').map(Number);
  
      // 设置目的地坐标
      this.setData({
        latitude_e: latitude,
        longitude_e: longitude,
        daohang: true // 显示导航相关UI
      });
  
      // 调用路线规划
      this.getRoute({
        location: `${longitude},${latitude}`, // 注意高德API需要的是 "经度,纬度" 格式
      }, 'end');
  
      // 清除存储（可选，根据需求决定是否在使用后清除）
      wx.removeStorageSync('selectedPlaceLocation');
 
    } else {
      console.log('未存储有效的坐标');
      wx.showToast({
        title: '未选择有效的目的地',
        icon: 'none'
      });
    }
  },
  //高德地图api没有实时导航，只有路线规划，气死，早知道不用了...
  onNavigateTap() {
    // 切换导航状态
    const newNavStatus = !this.data.isNavigating;
    
    // 根据状态控制定时器
    if (newNavStatus) {
      // 启动定时器（先清除可能存在的旧定时器）
      clearInterval(this.locationTimer); // 清除之前的定时器
      this.locationTimer = setInterval(() => {
        wx.getLocation({
          type: 'gcj02',
          success: (res) => {
            this.setData({
              latitude: res.latitude,
              longitude: res.longitude
            });
            console.log('当前位置更新:', res);
          },
          fail: (err) => {
            console.error('获取位置失败:', err);
          }
        });
        
      }, 3000);
    } else {
      // 停止定时器
      clearInterval(this.locationTimer);
    }
 
    // 更新导航状态
    this.setData({
      isNavigating: newNavStatus
    });
  },

    // 切换方式
  changeGaodeType(event) {
    console.log('切换方式，绘制路线', event.detail);
    this.setData({
      gaode_type: event.detail.gaode_type,
      mapState: false
    })
    if (!this.data.longitude_e) {
      return
    }
    // 绘制路线
    this.getRoute(this.data.mapEndObj, 'end')
  },
  handleCustomEvent: function (event) {
    console.log('接收到组件传递的数据：', event.detail);
    const data = event.detail
    this.setData({
      mapEndObj: data.info
    })
    this.getRoute(data.info, data.inputType)
  },
  // 路线搜索 默认驾车
  getRoute: function (info, type) {
    var that = this;
    console.log('搜索目的地及路线', info, type)
    if (type === 'start') {
      //当前位置
      const markersData = [{
        iconPath: "../images/marker_ch.png",
        id: 0,
        latitude: info.location.split(',')[1],
        longitude: info.location.split(',')[0],
        width: 23,
        height: 33,
        name: info.name,
        address: info.district
      }]
      this.setData({
        city: info.name,
        daohang: false,
        city_e: '',
        latitude: info.location.split(',')[1],
        longitude: info.location.split(',')[0],
        city: info.name,
        polyline: [],
        markers: markersData,
        includePoints: [{
          latitude: info.location.split(',')[1],
          longitude: info.location.split(',')[0]
        }]
      });
      
      that.showMarkerInfo(markersData, 0);
      //如果搜索当前位置，返回
      return
    } else {
      that.setData({
        daohang: true,
        city_e: info.name,
        latitude_e: info.location.split(',')[1],
        longitude_e: info.location.split(',')[0],
        city_e: info.name
      });
      
    }

    var key = gaode_key.Config.key;
    var myAmapFun = new amapFile.AMapWX({
      key: key
    });
    const gaodeParams = {
      origin: `${this.data.longitude},${this.data.latitude}`,//起点
      destination: `${this.data.longitude_e},${this.data.latitude_e}`,//终点
      success: function (data) {
        console.log('路线', data)
        var points = [];
        if (data.paths && data.paths[0] && data.paths[0].steps) {
          var steps = data.paths[0].steps;
          for (var i = 0; i < steps.length; i++) {
            var poLen = steps[i].polyline.split(';');
            for (var j = 0; j < poLen.length; j++) {
              points.push({
                longitude: parseFloat(poLen[j].split(',')[0]),
                latitude: parseFloat(poLen[j].split(',')[1])
              })
            }
          }
        }
        if (data.paths && data.paths[0] && data.paths[0].rides) {
          var steps = data.paths[0].rides;
          for (var i = 0; i < steps.length; i++) {
            var poLen = steps[i].polyline.split(';');
            for (var j = 0; j < poLen.length; j++) {
              points.push({
                longitude: parseFloat(poLen[j].split(',')[0]),
                latitude: parseFloat(poLen[j].split(',')[1])
              })
            }
          }
        }
        //开始点位和终点点位标记
        const markersData = [{
          iconPath: "../images/mapicon_navi_s.png",
          id: 0,
          latitude: that.data.latitude,
          longitude: that.data.longitude,
          width: 23,
          height: 33
        }, {
          iconPath: "../images/mapicon_navi_e.png",
          id: 1,
          latitude: that.data.latitude_e,
          longitude: that.data.longitude_e,
          width: 24,
          height: 34
        }]
        
        if (data.paths?.[0]?.steps?.[0]?.instruction) {
          const firstInstruction = data.paths[0].steps[0].instruction
          that.setData({
            currentInstruction: firstInstruction // 更新导航指令
          })
        }

        that.setData({

          polyline: [{//线的数据
            points: points,
            color: "#0091ff",
            width: 6
          }],
          markers: markersData,
          includePoints: [{
            latitude: that.data.latitude,
            longitude: that.data.longitude
          }, {
            latitude: that.data.latitude_e,
            longitude: that.data.longitude_e
          }],
          mapState: true
        });
        that.showMarkerInfo(markersData, 1);

        if (that.data.gaode_type === 'car') {
          if(data.paths[0] && data.paths[0].distance){
            const distanceInMeters = data.paths[0].distance; // 当前距离单位为米
            const distanceInKilometers = (distanceInMeters / 1000).toFixed(2); // 转换为公里，保留两位小数
            that.setData({
                 distance: distanceInMeters + '米' + ' (' + distanceInKilometers + '公里)' // 拼接字符串
              });
          }
          if(data.taxi_cost){
            that.setData({
              cost: '打车约' + parseInt(data.taxi_cost) + '元'
            });
          }
        }  else if (that.data.gaode_type === 'walk') {
          console.log('步行',data)
          if(data.paths[0] && data.paths[0].distance){
            const distanceInMeters = data.paths[0].distance; // 当前距离单位为米
            const distanceInKilometers = (distanceInMeters / 1000).toFixed(2); // 转换为公里，保留两位小数
            that.setData({
                 distance: distanceInMeters + '米' + ' (' + distanceInKilometers + '公里)' // 拼接字符串
              });
          }
          if(data.paths[0] && data.paths[0].duration){
            that.setData({
              cost: parseInt(data.paths[0].duration/60) + '分钟'
            });
          }
        } else if (that.data.gaode_type === 'bus') {
          console.log('公交', data)
          that.setData({
            distance:' ',
            cost:' '
          });
        } else if (that.data.gaode_type === 'riding') {
          console.log('骑行',data)
          if(data.paths[0] && data.paths[0].distance){
            const distanceInMeters = data.paths[0].distance; // 当前距离单位为米
            const distanceInKilometers = (distanceInMeters / 1000).toFixed(2); // 转换为公里，保留两位小数
            that.setData({
                 distance: distanceInMeters + '米' + ' (' + distanceInKilometers + '公里)' // 拼接字符串
              });
          }
          if(data.paths[0] && data.paths[0].duration){
            that.setData({
              cost: parseInt(data.paths[0].duration/60) + '分钟'
            });
          }
        } 

      },
      fail: function(info){
        console.log('出现问题', info)
      }
    }
    if (this.data.gaode_type === 'car') {
      // 驾车
      myAmapFun.getDrivingRoute(gaodeParams)//利用高德api获取驾车路线
    } else if (this.data.gaode_type === 'walk') {
      // 步行
      myAmapFun.getWalkingRoute(gaodeParams)
    } else if (this.data.gaode_type === 'bus') {
      // 公交
      myAmapFun.getTransitRoute({
        origin: `${this.data.longitude},${this.data.latitude}`,
        destination: `${this.data.longitude_e},${this.data.latitude_e}`,
        city: `${this.data.city}`,
        success: function(data){
          console.log('公交信息', data.transits)
          if(data && data.transits){
            var transits = data.transits;
            for(var i = 0; i < transits.length; i++){
              var segments = transits[i].segments;
              transits[i].transport = [];
              for(var j = 0; j < segments.length; j++){
                if(segments[j].bus && segments[j].bus.buslines && segments[j].bus.buslines[0] && segments[j].bus.buslines[0].name){
                  var name = segments[j].bus.buslines[0].name
                  if(j!==0){
                    name = '—🚌—' + name;
                  }
                  transits[i].transport.push(name);
                }
              }
            }
          }
          that.setData({
            transits: transits,
            mapState: true
          });
            
        },
        fail: function(info){
          wx.showModal({
            title: info
          })
          console.log('出现问题', info)
        }
      })

    } else if (this.data.gaode_type === 'riding') {
      // 步行
      myAmapFun.getRidingRoute(gaodeParams)
    }
  },
  showMarkerInfo: function(data,i){
    var that = this;
    that.setData({
      textData: {
        name: data[i].name,
        desc: data[i].address
      }
    });
    console.log('目的地',this.data.latitude_e,this.data.longitude_e)
  },
  changeMarkerColor: function(data,i){
    var that = this;
    var markers = [];
    for(var j = 0; j < data.length; j++){
      if(j==i){
        data[j].iconPath = "../images/marker_ch.png"; //如：..­/..­/img/marker_checked.png
      }else{
        data[j].iconPath = "../images/marker.png"; //如：..­/..­/img/marker.png
      }
      markers.push(data[j]);
    }
    that.setData({
      markers: markers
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
    console.log("清除计时器")
    // 清除定时器
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null; // 可选，将定时器引用置空
    }
  },

  onShow: function() {
    // 重置所有导航相关状态
    this.setData({
      isNavigating: false,
      daohang: false,
      mapState: true,
      city_e: '',
      latitude_e: '',
      longitude_e: '',
      polyline: [],
      transits: [],
      cost: '',
      distance: '',
      currentInstruction: ''
    });
  
    // 清除定时器
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null;
    }
  
    // 重新获取当前位置
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude
        });
      }
    });
  
    // 重置地图标记点（如果需要）
    var that = this;
    var myAmapFun = new amapFile.AMapWX({key:'844b60592ebc8a119e4b492a435a33a2'});
    myAmapFun.getPoiAround({
      iconPathSelected: '../images/marker_ch.png', 
      iconPath: '../images/marker.png', 
      success: function(data){
        markersData = data.markers;
        that.setData({
          markers: markersData
        });
        that.showMarkerInfo(markersData,0);
      }
    });
  },
  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清除定时器
    console.log("清除计时器")
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null; // 可选，将定时器引用置空
    }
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

  },
})