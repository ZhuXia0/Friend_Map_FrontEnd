/**
 * 网络请求方法
 * @param {地址} url
 * @param {请求参数，默认GET} method
 * @param {请求参数，一般post} params
 */



 function request(url,params,method="GET"){
   let promise =new Promise((resolve,reject)=>{
     //加载提示
     wx.showLoading({
       title: '数据加载中...',
       mask:true
     })
     //微信request请求发送
     wx.request({
       url: url,
       method: method,
       data: params,
       header:{
         "content-type":"application/json"
       },
       success:(res)=>{
         resolve(res);
       },
       fail:(error)=>{
         reject(error);
       },
       complete(){
         wx.hideLoading();
       }
     })
   })
   return promise;
 }
 //导出请求方法
 module.exports={
   request,
 }