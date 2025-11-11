let orderData = [];     //放新的訂單資料
const orderList = document.querySelector(".js-orderList");
//取得訂單再去跑render資料
//取得訂單資料
function init(){
    getOrderList();
}
init();
function getOrderList(){
    axios.get(`https://livejs-api.hexschool.io/api/livejs/v1/admin/${api_path}/orders`,{
        headers:{
            authorization : token,      //Authorization開頭大小寫沒差
        }
    })
    .then(function(res){
        orderData = res.data.orders;    //瀏覽器測試要先呼叫getOrderList()，再輸入orderData
        //組資料渲染畫面
        let str = "";
        orderData.forEach(function(item){   //瀏覽器輸入orderData會得到空陣列，在此因為需使用函式呼叫getOrderList()才可得到orderData，故此時會考慮初始化，使用函式init()，再呼叫init()
            const timeStamp = new Date(item.createdAt*1000);
            //組時間字串
            const orderTime = `${timeStamp.getFullYear()}/${timeStamp.getMonth()+1}/${timeStamp.getDate()}`;    //因為month是從0開始，故要加1，處理好時間字串在將訂單內的時間取代
            //組訂單內產品字串
            let productStr = "";
            item.products.forEach(function(productItem){    //避免自己混亂，裡面forEach的item改成productItem作區別
                productStr += `<p>${productItem.title}x${productItem.quantity}</p>`
            })
            //判斷訂單處理狀態
            let orderStatus = "";
            if(item.paid == true) {
                orderStatus = "已處理";
            }else {
                orderStatus = "未處理";
            }
            //組訂單字串                
            str += `
                <tr>
                    <td>${item.id}</td>
                    <td>
                        <p>${item.user.name}</p>
                        <p>${item.user.tel}</p>
                    </td>
                    <td>${item.user.address}</td>
                    <td>${item.user.email}</td>
                    <td>
                        ${productStr}
                    </td>
                    <td>${orderTime}</td>
                    <td class="orderStatus">
                        <a href="#" class="js-orderStatus" data-status="${item.paid}" data-id="${item.id}">${orderStatus}</a>
                    </td>
                    <td>
                        <input type="button" class="delSingleOrder-Btn js-orderDelete" data-id="${item.id}" value="刪除">
                    </td>
                </tr>`
        }) 
        orderList.innerHTML = str;  //渲染畫面
        renderC3();     //因為很多地方都會使用getOrderList()，更新訂單資料及渲染，故圖表也跟著一起綁定
        renderC3_L2();
    })
}

//處理訂單刪除按鈕
orderList.addEventListener("click", function(e){
    //考慮埋資料(若訂單狀態改變，考慮在訂單a標籤埋資料)
    e.preventDefault();
    const targetClass = e.target.getAttribute("class");
    let orderId = e.target.getAttribute("data-id");
    if(targetClass == "delSingleOrder-Btn js-orderDelete"){
        deleteOrderItem(orderId);
        return;
    }
    if(targetClass == "js-orderStatus"){
        let status = e.target.getAttribute("data-status");
        changeOrderStatus(status, orderId);
        return;
    }
})

//拆開上方邏輯，以函式處理
//修改訂單狀態
function changeOrderStatus(status, orderId){
    //需要帶值:狀態和訂單id
    let newStatus;
    if(status == true) {
        newStatus = false;
    }else {
        newStatus = true;
    }
    //修改訂單狀態，故使用API去修改
    axios.put(`https://livejs-api.hexschool.io/api/livejs/v1/admin/${api_path}/orders`,{
        "data": {
            "id": orderId,
            "paid": newStatus
        }
    },{
        headers:{
            authorization : token,
        }
    })
    .then(function(res){
        alert("修改訂單成功");
        getOrderList();     //取得新的訂單狀態並渲染
    })
}

//刪除訂單
function deleteOrderItem(orderId){
    axios.delete(`https://livejs-api.hexschool.io/api/livejs/v1/admin/${api_path}/orders/${orderId}`,{
        headers:{
            authorization : token,      //Authorization開頭大小寫沒差
        }
    })
    .then(function(res){
        alert("刪除該筆訂單成功");
        getOrderList();     //取得新的訂單狀態並渲染
    })
}

//製作圖表
function renderC3(){
    //針對類別作計算，故需要對物件資料做蒐集
    let total = {};
    orderData.forEach(function(item){
        item.products.forEach(function(productItem){
            if(total[productItem.category] == undefined) {
                //還是要自己加總，因為是算商品分類的金額，非所有購買金額
                total[productItem.category] = productItem.price*productItem.quantity;
            }else {                
                total[productItem.category] += productItem.price*productItem.quantity;
            }
        })
    })
    //做出資料關聯
    let categoryArr = Object.keys(total);   //取total的屬性
    let newData = [];
    //將資料整理成陣列格式以符合C3資料格式，其他方式可參考第七堂上課筆記
    categoryArr.forEach(function(item){
        let arr = [];
        arr.push(item);     //陣列索引值0放分類名稱
        arr.push(total[item]);  //陣列索引值1放分類的金額值
        newData.push(arr);      //組成C3資料陣列格式
    })
    let chart = c3.generate({
        bindto: '#chart', // HTML 元素綁定
        data: {
            type: "pie",
            columns: newData,
        },
        size: {
            width: 350
        }        
    });
}

//處理刪除全部訂單按鈕部分
const discardAllBtn = document.querySelector(".discardAllBtn");
discardAllBtn.addEventListener("click",function(e){
    e.preventDefault();
    axios.delete(`https://livejs-api.hexschool.io/api/livejs/v1/admin/${api_path}/orders`,{
        headers:{
            authorization : token,      //Authorization開頭大小寫沒差
        }
    })
    .then(function(res){
        alert("刪除全部訂單成功");
        getOrderList();     //取得新的訂單狀態並渲染
    })    
})

function renderC3_L2(){
    //資料蒐集
    let obj = {};
    orderData.forEach(function(item){
        item.products.forEach(function(productItem) {
            //針對品項作金額加總
            if(obj[productItem.title] == undefined){
                obj[productItem.title] = productItem.price*productItem.quantity;
            } else {
                obj[productItem.title] += productItem.price*productItem.quantity;
            }
        })
    })
    //資料關聯
    let originArr = Object.keys(obj);  //取obj的屬性
    let rankArr = [];   //儲存排序用的陣列，先整理成c3的資料格式，後續再使用sort排序
    originArr.forEach(function(item){
        //整理成c3的資料格式
        let arr = [];
        arr.push(item);
        arr.push(obj[item]);
        rankArr.push(arr);
    })
    //使用sort排序
    rankArr.sort(function(a,b){
        return b[1] - a[1];     //因為要用金額比大小，需取每筆資料陣列索引值為1的值
    })
    //判斷資料筆數，若超過4筆以上，商品品項及金額就統整為其他
    if(rankArr.length > 3){
        let otherTotal = 0;
        rankArr.forEach(function(item,index){
            if(index > 2){
                otherTotal += item[1];
            }
        })
        rankArr.splice(3);  //使用splice(i,n)，表刪除從陣列索引值i開始(包含i)n個元素，若未寫n，則表示刪除至陣列尾端，保留金額最多的前三筆
        rankArr.push(["其他",otherTotal]);
        //避免其他項目累加值超過前三，且希望依數值大小對應C3放置順序則最後須重新排序，下方依需求使用
        /*rankArr.sort(function(a,b){
            return b[1] - a[1];     //因為要用金額比大小，需取每筆資料陣列索引值為1的值
        })*/        
    }
    //c3圖表
    let chart = c3.generate({
        bindto: '#productItemChart', // HTML 元素綁定
        data: {
            type: "pie",
            columns: rankArr,
        },
        size: {
            width: 350
        },
        color: {
        pattern: ["#301E5F", "#5434A7", "#9D7FEA", "#DACBFF"]
        }        
    });    
}