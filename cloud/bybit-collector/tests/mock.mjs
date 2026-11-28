// 모의 Bybit V5 서버(서명 검사·7일 창·커서 페이지·한도 1회) + 모의 데이터. 외부 연결 없음.
import {createHmac} from 'node:crypto';
export const KEY='TESTKEY1234567890',SECRET='TESTSECRET1234567890abcdef';
export const H=3600000,D=86400000;
export function dataset(now){
 const t0=Math.floor((now-20*D)/H)*H;
 const ex=(id,sym,side,px,qty,fee,t,type='Trade')=>({symbol:sym,orderId:'o-'+id,orderLinkId:'',side,orderPrice:String(px),orderQty:String(qty),leavesQty:'0',createType:'CreateByUser',orderType:'Market',stopOrderType:'UNKNOWN',
  execFee:String(fee),execId:id,execPrice:String(px),execQty:String(qty),execType:type,execValue:String(px*qty),execTime:String(t),feeCurrency:'USDT',isMaker:false,feeRate:'0.00055',tradeIv:'',markIv:'',markPrice:String(px),indexPrice:'',underlyingPrice:'',blockTradeId:'',closedSize:'',extraFees:'',seq:Number(String(t).slice(-6))});
 const execs=[
  ex('b-1','BTCUSDT','Buy',90000,0.01,0.495,t0),
  ex('b-2','BTCUSDT','Buy',91000,0.01,0.5005,t0+H),
  ex('b-3','BTCUSDT','Sell',92000,0.02,1.012,t0+9*D),          // 다른 7일 창
  ex('e-1','ETHUSDT','Sell',3000,1,1.65,t0+10*D),
  ex('e-2','ETHUSDT','Buy',2900,1,1.595,t0+11*D,'BustTrade'),   // 청산 체결도 포함
  ex('f-1','ETHUSDT','Sell',3000,1,0,t0+11*D+60000,'Funding'),  // execType Funding 은 제외
  ex('s-1','SOLUSDT','Buy',150,10,0.825,now-20*60000)];           // 최근(거래 로그 아직 없음 → 나중에 채움)
 const log=(e,size,cash)=>({id:'1_'+e.symbol+'_'+e.execTime,symbol:e.symbol,category:'linear',side:e.side,transactionTime:e.execTime,type:'TRADE',transSubType:'',qty:e.execQty,size:String(size),currency:'USDT',tradePrice:e.execPrice,funding:'',fee:e.execFee,cashFlow:String(cash),change:'0',cashBalance:'1000',feeRate:'0.00055',bonusChange:'',tradeId:e.execId,orderId:e.orderId,orderLinkId:'',extraFees:''});
 const logs=[log(execs[0],'0.01',0),log(execs[1],'0.02',0),log(execs[2],'0',30),log(execs[3],'-1',0),log(execs[4],'0',100),
  {id:'2_ETHUSDT',symbol:'ETHUSDT',category:'linear',side:'Sell',transactionTime:String(t0+10*D+8*H),type:'SETTLEMENT',qty:'1',size:'-1',currency:'USDT',tradePrice:'3010',funding:'-1.25',fee:'0',cashFlow:'0',change:'-1.25',cashBalance:'1000',feeRate:'0.0001',tradeId:'x',orderId:'',extraFees:''},
  {id:'3_X',symbol:'',category:'linear',side:'None',transactionTime:String(t0+12*D),type:'TRANSFER_IN',qty:'500',size:'0',currency:'USDT',tradePrice:'',funding:'',fee:'',cashFlow:'500',change:'500',cashBalance:'1500',tradeId:'',orderId:''}];
 return {t0,execs,logs};
}
export function server({now,data,uid='123456789',readOnly=1,rate=0}){
 const st={req:[],rate,badSig:0,lateLog:null};
 const ok=(result,headers={})=>({status:200,headers:{get:k=>headers[k]??null},json:async()=>({retCode:0,retMsg:'OK',result,retExtInfo:{},time:now()})});
 const err=(rc,msg='err',headers={})=>({status:200,headers:{get:k=>headers[k]??null},json:async()=>({retCode:rc,retMsg:msg,result:{},time:now()})});
 function page(list,q,limit){const start=Number(q.get('cursor')||0);const items=list.slice(start,start+limit);return {list:items,nextPageCursor:start+limit<list.length?String(start+limit):''};}
 async function fetcher(url,init={}){
  const u=new URL(url),q=u.searchParams,path=u.pathname;st.req.push(path);
  if(path==='/v5/market/time')return {status:200,json:async()=>({retCode:0,result:{timeSecond:String(Math.floor(now()/1000))},time:now()})};
  const h=init.headers||{},ts=h['X-BAPI-TIMESTAMP'],sig=createHmac('sha256',SECRET).update(ts+KEY+h['X-BAPI-RECV-WINDOW']+u.search.slice(1)).digest('hex');
  if(h['X-BAPI-API-KEY']!==KEY||h['X-BAPI-SIGN']!==sig){st.badSig++;return err(10004,'sign');}
  if(st.rate>0){st.rate--;return err(10006,'Too many visits!',{'X-Bapi-Limit-Reset-Timestamp':String(now()+50)});}
  if(path==='/v5/user/query-api')return ok({id:'1',apiKey:KEY,readOnly,userID:Number(uid),ips:['52.62.80.210'],permissions:{ContractTrade:['Order','Position']}});
  const a=Number(q.get('startTime')),b=Number(q.get('endTime'));
  if((path==='/v5/execution/list'||path==='/v5/account/transaction-log')&&!(b-a<=7*D))return err(10001,'range');
  if(path==='/v5/execution/list'){if(q.get('category')!=='linear'||q.get('settleCoin')!=='USDT')return err(10001,'cat');
   const L=data.execs.filter(e=>+e.execTime>=a&&+e.execTime<=b).sort((x,y)=>+y.execTime-+x.execTime);return ok({category:'linear',...page(L,q,Number(q.get('limit'))||50)});}
  if(path==='/v5/account/transaction-log'){const L=data.logs.filter(l=>+l.transactionTime>=a&&+l.transactionTime<=b&&(st.lateLog==null||l.tradeId!==st.lateLog)).sort((x,y)=>+y.transactionTime-+x.transactionTime);return ok(page(L,q,Math.min(50,Number(q.get('limit'))||20)));}
  if(path==='/v5/account/wallet-balance')return ok({list:[{accountType:'UNIFIED',totalEquity:'1520.5',coin:[{coin:'USDT',equity:'1510.25',walletBalance:'1500.00000000',unrealisedPnl:'10.25'}]}]});
  if(path==='/v5/position/list')return ok({list:[{symbol:'SOLUSDT',side:'Buy',size:'10',avgPrice:'150',markPrice:'151',unrealisedPnl:'10',leverage:'5',tradeMode:0,positionIdx:0,stopLoss:'140',takeProfit:'',liqPrice:'',positionValue:'1500'},{symbol:'ETHUSDT',side:'',size:'0'}],nextPageCursor:''});
  return {status:404,json:async()=>({})};
 }
 return {fetcher,st};
}
