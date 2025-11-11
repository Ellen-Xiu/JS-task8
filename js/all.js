const productList = document.querySelector(".productWrap");
const productSelect = document.querySelector(".productSelect");
const cartList = document.querySelector(".shoppingCart-tableList");
let productData = [];
let cartData = [];
//小重構(初始化)
function init(){
    getProductList();   //要取得最新產品資訊
    getCartList();      //要取得最新購物車資訊
}
init();
function getProductList(){
    axios.get(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/products`)
    .then(function(res){
        productData = res.data.products;    //產品資料為陣列
        renderProductList();
    })
}
function assembleProdocutHTMLItem(item){
    return `<li class="productCard">
                <h4 class="productType">新品</h4>
                <img src="${item.images}" alt="">
                <a href="#" class="addCartBtn" data-id="${item.id}">加入購物車</a>
                <h3>${item.title}</h3>
                <del class="originPrice">NT$${toThousands(item.origin_price)}</del>
                <p class="nowPrice">NT$${toThousands(item.price)}</p>
            </li>`
}
function renderProductList(){
    let str = "";
    productData.forEach(function(item) {
        str += assembleProdocutHTMLItem(item);
    })
    productList.innerHTML = str;
}
//篩選功能處理
productSelect.addEventListener("change", function(e){
    const category = e.target.value;
    if (category == "全部") {
        renderProductList();
        return;
    }
    let str = "";
    productData.forEach(function(item) {
        if (item.category == category) {
            str += assembleProdocutHTMLItem(item);
        }
    })
    productList.innerHTML = str;
})

//處理加入購物車
//先將productList綁監聽
productList.addEventListener("click",function(e) {
    e.preventDefault();     //避免預設行為，例如:因連結為#，點擊按鈕會跳至頁面上方
    let addCartClass = e.target.getAttribute("class");
    if (addCartClass !== "addCartBtn"){
        return;
    }
    let productID = e.target.getAttribute("data-id");
    let numCheck = 1;
    //確認點擊商品與現有購物車內容CartData比較
    cartData.forEach(function(item){
        if (item.product.id === productID) {    //判斷點擊商品ID是否與購物車商品ID相同，若相同執行括號內的內容，取出購物車現有商品數量再加一後，重新賦值給numCheck
            numCheck = item.quantity += 1;
        }
    })
    //加入購物車修改購物車資料庫內容
    //須注意post api請求需follow傳送資料的格式
    axios.post(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/carts`,{
        "data": {
            "productId": productID,  //"V38RXMlz74j0xdcde8PD",改成對應的連結內容
            "quantity": numCheck        //2,改成對應的連結內容
        }
    }).then (function(res){
        alert(`商品已加入購物車`);    //此時按加入購物車按鈕有加入但無網頁畫面更新，故需渲染畫面，下一步呼叫getCartList()
        getCartList();
    })

})

//取得購物車資訊
function getCartList(){
    axios.get(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/carts`)
        .then (function(res){
            document.querySelector(".js-total").textContent = toThousands(res.data.finalTotal);
            cartData = res.data.carts;  //取得資料庫購物車資訊後，將現有資料賦予至cartData
            //組HTML資訊
            let str = "";
            cartData.forEach(function(item){
                str += `<tr>
                        <td>
                            <div class="cardItem-title">
                                <img src="${item.product.images}" alt="">
                                <p>${item.product.title}</p>
                            </div>
                        </td>
                        <td>NT$${toThousands(item.product.price)}</td>
                        <td>${item.quantity}</td>
                        <td>NT$${toThousands(item.product.price * item.quantity)}</td>
                        <td class="discardBtn">
                            <a href="#" class="material-icons" data-id="${item.id}" data-product="${item.product.title}">
                                clear
                            </a>
                        </td>
                    </tr>  `
            })
            cartList.innerHTML = str;
        })
}


//處理刪除購物車功能
cartList.addEventListener("click",function(e){
    e.preventDefault();      //取消預設行為，如點按鈕跳到網頁上方
    //因需針對購物車該品項做刪除，故需再html內埋購物車id，使用data-id="item.id"
    const cartId = e.target.getAttribute("data-id");
    const cartProduct = e.target.getAttribute("data-product");
    //處理刪除行為
    axios.delete(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/carts/${cartId}`)
    .then(function(res){
        alert(`刪除商品:${cartProduct}單筆購物車成功`);    //此時畫面尚未更新，下一步需使用getCartList()更新資料並渲染畫面ps:alert要帶入商品名稱，要在html埋data-product
        getCartList();
    })
})

//刪除全部購物車流程
const discardAllBtn = document.querySelector(".discardAllBtn");
discardAllBtn.addEventListener("click",function(e){
    e.preventDefault();     //避免瀏覽器預設行為
    //因為只有一顆按鈕，故不需判斷點擊的範圍，可以直接處理刪除的操作
    axios.delete(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/carts`)
    .then(function(res){
        alert("刪除全部購物車成功!");   //此時畫面尚未更新，下一步需使用getCartList()更新資料並渲染畫面
        getCartList();
    })
    .catch(function(res){   //需處理錯誤判斷
        alert("購物車已全部清空，請勿重複點擊");
    })
})

//變數先寫取DOM元素，確認有取到後，再加上.value並測試

//送出訂單
const orderInfoBtn = document.querySelector(".orderInfo-btn");
orderInfoBtn.addEventListener("click",function(e){
    e.preventDefault();     //取消默認表單送出行為，要使用JS傳送
    //用戶須滿足兩條件:詳填訂單資訊、購物車有品項
    if(cartData.length == 0) {
        alert("請加入商品至購物車");
        return;
    }
    //送出訂單資訊驗證
    //簡單除錯
    const customerName = document.querySelector("#customerName").value;
    const customerPhone = document.querySelector("#customerPhone").value;
    const customerEmail = document.querySelector("#customerEmail").value;
    const customerAddress = document.querySelector("#customerAddress").value;
    const customerTradeWay = document.querySelector("#tradeWay").value;
    if(customerName == "" || customerPhone == "" || customerEmail == "" || customerAddress == "" || customerTradeWay == ""){
        alert("請輸入完整訂單資訊");
        return;     //沒填資料就中斷程式
    }   
    //接下送出資料更新客戶訂單，後續會使用到data
    axios.post(`https://livejs-api.hexschool.io/api/livejs/v1/customer/${api_path}/orders`,{
        "data": {
            "user": {
            "name": customerName,
            "tel": customerPhone,
            "email": customerEmail,
            "address": customerAddress,
            "payment": customerTradeWay
            }
        }        
    }).then(function(res){
        alert("訂單建立成功");
        //處理送出後清空欄位及回到預設值
        document.querySelector("#customerName").value = "";
        document.querySelector("#customerPhone").value = "";
        document.querySelector("#customerEmail").value = "";
        document.querySelector("#customerAddress").value = "";
        document.querySelector("#tradeWay").value = "ATM";        
        getCartList();
    })
})
//驗證表單
const orderInfoInput = document.querySelectorAll(".orderInfo-input");   //陣列格式
const orderInfoMessage = document.querySelectorAll(".orderInfo-message");
orderInfoInput.forEach(function(item){
    item.addEventListener("blur",function(e){
        inputValue = e.target.value;
        inputId = e.target.id;
        input = e.target;
        remindMessage = e.target.nextElementSibling;
        if(inputValue == "") {
            remindMessage.textContent = `${input.name}必填`;
            remindMessage.style.display = "block";
            return;
        }
        if(inputId == "customerPhone" && validatePhone(inputValue) == false) {
            remindMessage.textContent = "請輸入正確電話號碼格式";
            remindMessage.style.display = "block";
            return;
        }
        if(inputId == "customerEmail" && validateEmail(inputValue) == false) {
            remindMessage.textContent = "請輸入正確email格式";
            remindMessage.style.display = "block";
            return;
        }
        // 驗證通過清除提示
        remindMessage.textContent = "";
        remindMessage.style.display = "none";        
    })
})


//util js(工具類js有時候會額外獨立出來)
function toThousands(x){
    let parts = x.toString().split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
}
function validateEmail(mail) {
  if (/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/.test(mail)) {
    return true
  }
  return false;
}
function validatePhone(phone) {
  if (/^[09]{2}\d{8}$/.test(phone)) {
    return true
  }
  return false;
}