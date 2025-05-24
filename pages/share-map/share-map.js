// pages/map/map.js
var amapFile = require('../../libs/amap-wx.130.js');
var gaode_key = require('../../libs/config');
const {request} = require("../../utils/request") 

Page({
  data: {
    key: '844b60592ebc8a119e4b492a435a33a2', // 高德地图key
    isNavigating: false,
    markers: [],
    latitude: '',
    longitude: '',
    gaode_type: 'walk',
    latitude_e: '', // 目的地x
    longitude_e: '', // 目的地y
    polyline: [],
    includePoints: [],
    distance: '',
    cost: '',
    daohang: false,
    currentInstruction: '',
    
    // 房间信息相关
    showRoomInfo: false,
    roomInfo: {
      name: '共享会议室',
      id: '山东大学软件园',
      capacity: '8人',
      description: '配备投影仪、白板、视频会议设备',
      inviteCode: 'MEET1234'
    },
    
    // 导航控制相关
    navigationControls: [
      { type: 'walk', name: '步行', icon: '../images/share-map-walk.png' },
      { type: 'riding', name: '骑行', icon: '../images/share-map-bike.png' },
      { type: 'car', name: '驾车', icon: '../images/share-map-car.png' },
      { type: 'bus', name: '公交', icon: '../images/share-map-bus.png' }
    ]
  },

  onLoad: function() {
    this.initLocation();
    const roomData = wx.getStorageSync('roomData'); 
    // 如果读取成功且数据有效
    if (roomData) {
      this.setData({
        'roomInfo.name': roomData.groupName,
        'roomInfo.id': roomData.groupId,
        'roomInfo.capacity': roomData.numberPeople,
        'roomInfo.description': roomData.introduction,
        'roomInfo.inviteCode': roomData.groupCode
      });
    } else {
      console.log('未找到房间数据，使用默认值');
      // 可以选择在这里请求最新数据或保持默认值
    }
    this.selectbyroomid();
  },

  // 初始化位置
  initLocation: function() {
    var that = this;
    wx.getLocation({
      type: 'gcj02',
      success: function(res) {
        that.setData({
          latitude: res.latitude,
          longitude: res.longitude,
          markers: [{
            id: 0,
            latitude: res.latitude,
            longitude: res.longitude,
            iconPath: '../images/location.png',
            width: 30,
            height: 30
          }]
        });
        // 设置房间位置回到初始位置
        that.setData({
          latitude_e: res.latitude ,
          longitude_e: res.longitude 
        });
      },
      fail: function(err) {
        console.error('获取位置失败:', err);
        // 默认北京位置
        that.setData({
          latitude: 39.908775,
          longitude: 116.397495,
          latitude_e: 39.913775,
          longitude_e: 116.402495
        });
      }
    });
  },
  selectbyroomid: function() {
    const roomData = wx.getStorageSync('roomData'); 
    const groupId = roomData.groupId;
    const that = this;
    
    request("http://10.27.217.228:8081/room/get-room-member", groupId, "POST").then(res => {
      console.log('得到的同房间成员', res);
      
      if (res.data && res.data.length > 0) {
        // 转换成员数据为地图标记
        const memberMarkers = res.data.map((member, index) => {
          return {
            id: index + 2, // 从2开始，0和1是起点和终点
            latitude: parseFloat(member.memberLatitude),
            longitude: parseFloat(member.memberLongitude),
            iconPath: member.avatarUrl,
            width: 25,
            height: 25,
            callout: {
              content: member.nickname,
              color: '#ffffff',
              bgColor: '#1E90FF',
              padding: 5,
              borderRadius: 4,
              display: 'ALWAYS'
            }
          };
        });
        
        // 使用 concat 方法代替扩展运算符
        const currentMarkers = this.data.markers;
        const allMarkers = currentMarkers.concat(memberMarkers);
        
        // 创建包含点数组
        const includePoints = [];
        currentMarkers.forEach(marker => {
          includePoints.push({
            latitude: marker.latitude,
            longitude: marker.longitude
          });
        });
        memberMarkers.forEach(marker => {
          includePoints.push({
            latitude: marker.latitude,
            longitude: marker.longitude
          });
        });
        
        that.setData({
          markers: allMarkers,
          includePoints: includePoints
        });
      }
    }).catch(err => {
      console.error('获取同房间成员失败:', err);
    });
  },
  handleMarkerTap: function(e) {
    const markerId = e.markerId;
    const markers = this.data.markers;
    
    // 找到被点击的标记（排除自己的位置标记）
    if (markerId >= 2) {
      const clickedMarker = markers.find(m => m.id === markerId);
      
      if (clickedMarker) {
        this.setData({
          // 设置目的地坐标
          latitude_e: clickedMarker.latitude,
          longitude_e: clickedMarker.longitude,
          nickname:"好朋友",
          // 更新终点标记
          markers: markers.map(m => {
            if (m.id === 1) { // 终点标记
              return {
                ...m,
                latitude: clickedMarker.latitude,
                longitude: clickedMarker.longitude
              };
            }
            return m;
          })
        });
        
        // 自动开始导航
        this.navigateToMember(clickedMarker);
      }
    }
  },
  
  navigateToMember: function(memberMarker) {
    this.setData({ daohang: true });
    
    this.getRoute({
      name: memberMarker.nickName || '成员位置',
      location: `${memberMarker.longitude},${memberMarker.latitude}`,
      district: ''
    }, 'end');
  },








  // 显示/隐藏房间信息
  toggleRoomInfo: function() {
    this.setData({
      showRoomInfo: !this.data.showRoomInfo
    });
  },

  // 复制邀请码
  copyInviteCode: function() {
    wx.setClipboardData({
      data: this.data.roomInfo.inviteCode,
      success: function() {
        wx.showToast({
          title: '邀请码已复制',
          icon: 'success'
        });
      }
    });
  },

  // 开始导航到房间
  navigateToRoom: function() {
    if (!this.data.latitude_e || !this.data.longitude_e) {
      wx.showToast({
        title: '未设置目的地',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      daohang: true
    });
    this.getRoute({
      name: this.data.roomInfo.name,
      location: `${this.data.longitude_e},${this.data.latitude_e}`,
      district: this.data.roomInfo.address
    }, 'end');
  },

  // 切换导航方式
  changeGaodeType: function(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      gaode_type: type
    });
    if (this.data.daohang) {
      this.getRoute({
        name: this.data.roomInfo.name,
        location: `${this.data.longitude_e},${this.data.latitude_e}`,
        district: this.data.roomInfo.address
      }, 'end');
    }
  },

  // 路线规划
  getRoute: function(info, type) {
    var that = this;
    var myAmapFun = new amapFile.AMapWX({
      key: that.data.key
    });
    
    const gaodeParams = {
      origin: `${this.data.longitude},${this.data.latitude}`,
      destination: `${this.data.longitude_e},${this.data.latitude_e}`,
      success: function(data) {
        console.log('路线数据:', data);
        var points = [];
        
        // 公交导航特殊处理
      if (that.data.gaode_type === 'bus') {
        that.handleBusRoute(data);
        return;
      }

        // 处理路线数据 - 特别处理骑行数据
        if (that.data.gaode_type === 'riding' && data.paths && data.paths[0] && data.paths[0].rides) {
          // 骑行路线处理
          var rides = data.paths[0].rides;
          for (var i = 0; i < rides.length; i++) {
            var poLen = rides[i].polyline.split(';');
            for (var j = 0; j < poLen.length; j++) {
              points.push({
                longitude: parseFloat(poLen[j].split(',')[0]),
                latitude: parseFloat(poLen[j].split(',')[1])
              });
            }
          }
        } 
        else if (data.paths && data.paths[0] && data.paths[0].steps) {
          // 其他导航方式处理
          var steps = data.paths[0].steps;
          for (var i = 0; i < steps.length; i++) {
            var poLen = steps[i].polyline.split(';');
            for (var j = 0; j < poLen.length; j++) {
              points.push({
                longitude: parseFloat(poLen[j].split(',')[0]),
                latitude: parseFloat(poLen[j].split(',')[1])
              });
            }
          }
        }
        
        // 设置标记点
        const markersData = [{
          iconPath: "../images/location.png",
          id: 0,
          latitude: that.data.latitude,
          longitude: that.data.longitude,
          width: 30,
          height: 30
        }, {
          iconPath: "../images/room.png",
          id: 1,
          latitude: that.data.latitude_e,
          longitude: that.data.longitude_e,
          width: 30,
          height: 30
        }];
        
        // 更新导航指令 - 骑行使用rides[0].instruction，其他使用steps[0].instruction
        let firstInstruction = '';
        if (that.data.gaode_type === 'riding' && data.paths?.[0]?.rides?.[0]?.instruction) {
          firstInstruction = data.paths[0].rides[0].instruction;
        } 
        else if (data.paths?.[0]?.steps?.[0]?.instruction) {
          firstInstruction = data.paths[0].steps[0].instruction;
        }
        
        that.setData({
          currentInstruction: firstInstruction
        });
        
        // 更新距离和时间
        if (data.paths[0]) {
          const distanceInMeters = data.paths[0].distance || 0;
          const distanceInKilometers = (distanceInMeters / 1000).toFixed(2);
          const duration = parseInt((data.paths[0].duration || 0) / 60);
          
          let costInfo = '';
          if (that.data.gaode_type === 'car' && data.taxi_cost) {
            costInfo = '打车约' + parseInt(data.taxi_cost) + '元';
          } else if (that.data.gaode_type === 'walk' || that.data.gaode_type === 'riding') {
            costInfo = duration + '分钟';
          }
          
          that.setData({
            distance: distanceInMeters + '米 (' + distanceInKilometers + '公里)',
            cost: costInfo
          });
        }
        
        that.setData({
          polyline: [{
            points: points,
            color: "#0091ff",
            width: 6
          }],
          markers: markersData,
          includePoints: markersData.map(marker => ({
            latitude: marker.latitude,
            longitude: marker.longitude
          }))
        });
      },
      fail: function(info) {
        console.log('路线规划失败:', info);
        wx.showToast({
          title: '路线规划失败',
          icon: 'none'
        });
      }
    };
    
    // 根据不同类型调用API
    switch (this.data.gaode_type) {
      case 'car':
        myAmapFun.getDrivingRoute(gaodeParams);
        break;
      case 'walk':
        myAmapFun.getWalkingRoute(gaodeParams);
        break;
      case 'riding':
        myAmapFun.getRidingRoute(gaodeParams);
        break;
      case 'bus':
        myAmapFun.getTransitRoute({
          origin: `${this.data.longitude},${this.data.latitude}`,
          destination: `${this.data.longitude_e},${this.data.latitude_e}`,
          city: '北京', // 应根据当前位置获取城市
          success: function(data) {
            that.handleBusRoute(data);
          },
          fail: function(info) {
            console.log('公交查询失败:', info);
            wx.showToast({
              title: '公交查询失败',
              icon: 'none'
            });
          }
        });
        break;
    }
  },

  // 开始/结束导航
  onNavigateTap: function() {
    const newNavStatus = !this.data.isNavigating;
    
    if (newNavStatus) {
      // 启动定时器更新位置
      this.locationTimer = setInterval(() => {
        wx.getLocation({
          type: 'gcj02',
          success: (res) => {
            this.setData({
              latitude: res.latitude,
              longitude: res.longitude
            });
            // 如果正在导航，重新规划路线
            if (this.data.isNavigating) {
              this.getRoute({
                name: this.data.roomInfo.name,
                location: `${this.data.longitude_e},${this.data.latitude_e}`,
                district: this.data.roomInfo.address
              }, 'end');
            }
          }
        });
      }, 3000);
    } else {
      // 停止定时器
      clearInterval(this.locationTimer);
    }
    
    this.setData({
      isNavigating: newNavStatus
    });
  },

  // 处理公交路线数据
handleBusRoute: function(data) {
  console.log('公交路线数据',data);
  if (!data.transits || data.transits.length === 0) {
    wx.showToast({
      title: '未找到公交路线',
      icon: 'none'
    });
    return;
  }

  // 处理公交路线信息
  const transits = data.transits.map((transit, index) => {
    // 提取公交线路信息
    const busLines = [];
    transit.segments.forEach(segment => {
      if (segment.bus && segment.bus.buslines && segment.bus.buslines.length > 0) {
        busLines.push(segment.bus.buslines[0].name);
      }
    });

    return {
      id: index,
      cost: transit.cost + '元',
      duration: Math.ceil(transit.duration / 60) + '分钟',
      walkingDistance: transit.walking_distance + '米',
      busLines: busLines.join(' → '),
      distance: transit.distance + '米',
      selected: index === 0 // 默认选中第一个方案
    };
  });

  this.setData({
    busPlans: transits,
    showBusPlans: true,
    distance: data.distance + '米',
    cost: '公交约' + transits[0].cost
  });
},

// 选择公交方案
selectBusPlan: function(e) {
  const index = e.currentTarget.dataset.index;
  const busPlans = this.data.busPlans.map((plan, i) => {
    plan.selected = i === index;
    return plan;
  });
  
  this.setData({
    busPlans: busPlans,
    cost: '公交约' + busPlans[index].cost
  });
},




  onHide: function() {
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
    }
  },

  onUnload: function() {
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
    }
    const loginInfo = wx.getStorageSync('loginInfo')
    const openid = loginInfo.openid
    request("http://10.27.217.228:8081/room/close-room",openid, "POST")
  }
});