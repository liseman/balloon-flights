// ChirpStack v4 codec: port2 GPS v1, 11 bytes, network byte order.
function decodeUplink(input) {
 var b=input.bytes;
 if(input.fPort===1 && b.length===4)return {data:{test_payload:b}};
 if(input.fPort!==2 || b.length!==11)return {errors:["Expected GPS port2 / 11 bytes"]};
 function i32(i){return (b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3];}
 var lat=i32(0)/100000,lon=i32(4)/100000;
 if(Math.abs(lat)>90||Math.abs(lon)>180||b[10]>99)return {errors:["Invalid GPS fields"]};
 return {data:{latitude:lat,longitude:lon,altitude_m:((b[8]<<8)|b[9])-1000,satellites:b[10]}};
}
if(typeof module!=="undefined")module.exports={decodeUplink};
