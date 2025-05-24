var amapFile = require('../../libs/amap-wx.130.js');
const { request } = require("../../utils/request");

Page({
  data: {
    selectedPlaceId: null, // 用于跟踪选中的地点ID
    nearbyPlaces: [],
    listRecord:[],
    types: [
      { type: '餐饮服务', name: '餐饮', icon: '../images/near_food.png' },
      { type: '购物服务', name: '购物', icon: '../images/near_shopping.png' },
      { type: '住宿服务', name: '住宿', icon: '../images/near_hotel.png' },
      { type: '商务住宅', name: '商务', icon: '../images/near_commerce.png' },
      { type: '生活服务', name: '生活', icon: '../images/near_life.png' }
    ],
    currentType: '' // 当前选中的类型
  },

  onPlaceSelect(e) {
    const id = e.currentTarget.dataset.id;
    // 如果点击的是已选中的项，则取消选中
    this.setData({
      selectedPlaceId: this.data.selectedPlaceId === id ? null : id
    });

    const location = e.currentTarget.dataset.location; // 获取点击地点的经纬度
    
    // 如果点击的是已选中的项，则取消选中
    this.setData({
      selectedPlaceLocation: this.data.selectedPlaceLocation === location ? null : location,
    });
 
    // 存储经纬度到本地存储
    wx.setStorageSync('selectedPlaceLocation', this.data.selectedPlaceLocation);
   
    console.log('存储的地点经纬度:', this.data.selectedPlaceLocation);
    //读取存储的个人openid,添加要求数据一起存储为selectedPlaceInformation
    wx.getStorage({
      key: "loginInfo",
      success: (res) => {
        const selectedPlaceInformation = {
          id:null,
          shopid: id,
          location: location,
          name: e.currentTarget.dataset.name,
          description: e.currentTarget.dataset.description,
          image: e.currentTarget.dataset.image,
          openid: res.data.openid
        };
        wx.setStorageSync('selectedPlaceInformation', selectedPlaceInformation);
        
      },
      
    });
},

  onGiveStar() {
    // 从本地存储读取选中的地点信息
    const selectedPlaceInformation = wx.getStorageSync('selectedPlaceInformation');
    
    if (!selectedPlaceInformation) {
      wx.showToast({
        title: '请先选择地点',
        icon: 'none'
      });
      return;
    }
  
    // 发送到后端
    request("http://10.27.217.228:8081/weixin/give-star",selectedPlaceInformation, "POST").then((res) => {
      
        if (res.statusCode === 200) {
          wx.showToast({
            title: '收藏成功',
            icon: 'success'
          });
        } else {
          wx.showToast({
            title: '收藏失败: ' + (res.data.message || '未知错误'),
            icon: 'none'
          });
        }
    }
    );
  },
  onNavigateTap() {
    wx.switchTab({
      url: `../firstpage/firstpage`, // 传递placeId参数
      success: () => {
        console.log('跳转成功')
      }
    })
  },

  onShow: function() {
    // 每次页面显示时重置 currentType
    this.setData({ currentType: '' });
    this.getNearbyPlaces();
  },

  onLoad: function() {
    this.getNearbyPlaces(); // 默认加载所有或某个默认类型的 POI
  },

  // Haversine公式计算距离的方法
  haversineDistance: function(lat1, lon1, lat2, lon2) {
    const R = 6371; // 地球半径，单位：公里
    const radian = (d) => d * Math.PI / 180; // 角度转弧度
 
    const lat1R = radian(lat1);
    const lon1R = radian(lon1);
    const lat2R = radian(lat2);
    const lon2R = radian(lon2);
 
    const dLat = lat2R - lat1R;
    const dLon = lon2R - lon1R;
 
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1R) * Math.cos(lat2R) * Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
 
    return R * c; // 返回单位为公里的距离
  },


  getNearbyPlaces: function(type = '') {
    const that = this;
    const myAmapFun = new amapFile.AMapWX({
      key: '844b60592ebc8a119e4b492a435a33a2'
    });

    wx.getLocation({
      type: 'gcj02',
      success(res) {
        const { latitude, longitude } = res;

        // 添加微小的随机数到经纬度,使每次刷新的店铺都不同
        const randomFactor = 0.01; // 随机因子，可以根据需要调整大小，调整刷新的变动
        const randomLatitude = latitude + (Math.random() - 0.5) * 2 * randomFactor;
        const randomLongitude = longitude + (Math.random() - 0.5) * 2 * randomFactor;

        myAmapFun.getPoiAround({
          location: `${randomLongitude},${randomLatitude}`, // 使用调整后的经纬度
          querytypes: type, // 使用选中的类型进行查询
          success: function(data) {
            console.log(data);
            const nearbyPlaces = data.poisData.map(poi => {
              const imageUrl = poi.photos && poi.photos.length > 0 ? poi.photos[0].url : 'https://picsum.photos/200/200';
              const ratingValue = poi.biz_ext && poi.biz_ext.rating && poi.biz_ext.rating.length > 0
                ? (Array.isArray(poi.biz_ext.rating) ? poi.biz_ext.rating.join(', ') : poi.biz_ext.rating)
                : '暂无评分';
                // 使用Haversine公式计算准确距离
                const locationArray = poi.location.split(',').map(Number);
                const poiLng = locationArray[0];
                const poiLat = locationArray[1];
                const accurateDistance = that.haversineDistance(latitude, longitude, poiLat, poiLng);
              return {
                id: poi.id,
                name: poi.name,
                description: poi.address || '暂无简介',
                rating: ratingValue,
                image: imageUrl,
                distance:accurateDistance.toFixed(3),
                location: poi.location
              };
            });

            that.setData({ nearbyPlaces });
            console.log('列表内容：',nearbyPlaces)//根据列表内容得到经纬度，并进行路线规划
          },
          fail: function(info) {
            console.error(info);
          }
        });
      }
    });
  },

  onTypeButtonTap: function(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentType: type });
    this.getNearbyPlaces(type); // 根据选中的类型重新获取 POI
  }
});