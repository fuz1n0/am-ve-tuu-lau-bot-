'use strict';
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');

const PALETTE = [
 ['Họa Sư','Đan Thanh','Họa Tiên','#D9A0B5','#B99BD8','#FFE0B5'],
 ['Thi Nhân','Thi Sĩ','Thi Tiên','#B7A2D5','#8CACE0','#F4D8FA'],
 ['Thư Sinh','Chấp Bút','Văn Thánh','#C4B49A','#D8C9AA','#F7DE88'],
 ['Nhạc Sư','Tri Âm','Nhạc Thánh','#8FAFD4','#9CCFD5','#DAD1FF'],
 ['Ca Giả','Danh Ca','Ca Thần','#DB9BA0','#D9AED0','#FFD6AA'],
 ['Trù Sư','Ngự Trù','Thực Thần','#D6B17B','#E5A18A','#FFE493'],
 ['Ảnh Sư','Lưu Ảnh','Ảnh Thánh','#88B8B4','#99B9DF','#CDFBE9'],
 ['Hóa Trang Sư','Thiên Diện','Huyễn Diện Tiên','#BE9EC8','#E0A1C5','#A9DCFA'],
 ['Công Tượng','Xảo Tượng','Thiên Công','#A6BC92','#D0CCA1','#F5DE9B'],
 ['Du Hiệp','Cao Thủ','Du Hí Chi Thần','#81B9D5','#AA91DD','#F5DA8C'],
];
const number = hex => parseInt(hex.slice(1),16);
const normalize = s => s.normalize('NFKC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]/gu,'');
const separator = (name,hex) => ({name,aliases:[],primary:number(hex),secondary:null});
const catalog = [separator('「 藝 ︲ Nghệ Nhân 」'+'⠀'.repeat(20),'#A8ADB5')];
for(const [rank,head,color] of [[3,'┈ 上 ︲ Thượng Phẩm ┈','#C9B68D'],[2,'┈ 中 ︲ Trung Phẩm ┈','#A4AFBE'],[1,'┈ 下 ︲ Hạ Phẩm ┈','#A49A90']]){
 catalog.push(separator(head,color));
 for(const a of PALETTE){
   const name=a[rank-1];
   catalog.push({name:name+' ︲ '+'𝐈'.repeat(rank),aliases:[name],primary:number(a[3]),secondary:rank===1?null:number(a[rank+2])});
 }
}
const busy=new Set(),pending=new Set();
const reason='TLQ: Lão Bản xác nhận đồng bộ Nghệ Nhân';
const flags=PermissionsBitField.Flags;
const sensitive=['Administrator','ManageRoles','ManageGuild','ManageChannels','ManageWebhooks','KickMembers','BanMembers','ModerateMembers','ManageMessages','MentionEveryone'].map(k=>flags[k]).filter(v=>v!==undefined);
const safeText=s=>String(s).replace(/[\r\n]/g,' ').replace(/[@\x60]/g,'').slice(0,100);
const allowedMentions={parse:[],repliedUser:false};
const sorted=roles=>[...roles.values()].sort((a,b)=>b.comparePositionTo(a));
function plan(roles,bot,anchorId){
 const all=sorted(roles),matches=[],used=new Set();
 for(const item of catalog){
   const keys=new Set([item.name,...item.aliases].map(normalize));
   const candidates=all.filter(r=>keys.has(normalize(r.name)) && r.id!==r.guild.id);
   if(candidates.length>1)throw Error('Role trùng hoặc tên gần giống: '+safeText(item.name)+'. Hãy giữ đúng một role rồi thử lại.');
   const role=candidates[0]||null;
   if(role){
     if(used.has(role.id))throw Error('Một role khớp nhiều danh hiệu.');
     used.add(role.id);
     if(role.managed||!role.editable||role.comparePositionTo(bot.roles.highest)>=0)throw Error('Không thể quản lý role '+safeText(role.name)+'. Kéo role Ám Vệ lên cao hơn.');
     if(sensitive.some(f=>role.permissions.has(f)))throw Error('Role '+safeText(role.name)+' có quyền quản trị/điều hành. Ám Vệ sẽ không tự di chuyển role này.');
   }
   matches.push({item,role});
 }
 let anchor;
 if(anchorId){
   anchor=roles.get(anchorId);
   if(!anchor||used.has(anchor.id)||anchor.id===anchor.guild.id||anchor.comparePositionTo(bot.roles.highest)>0)throw Error('Role mốc không hợp lệ: chọn role khác, không thuộc Nghệ Nhân, ở ngang hoặc dưới role cao nhất của Ám Vệ.');
 }else{
   const top=all.findIndex(r=>used.has(r.id));
   if(top<=0)throw Error('Chưa tìm thấy role Nghệ Nhân cũ để xác định vị trí. Dùng avsetup nghenhan <ID role mốc> để chọn vị trí ngay bên dưới role đó.');
   anchor=all.slice(0,top).reverse().find(r=>!used.has(r.id));
   if(!anchor||anchor.comparePositionTo(bot.roles.highest)>0)throw Error('Role mốc nằm trên Ám Vệ. Hãy chọn ID role mốc thấp hơn.');
 }
 const missing=matches.filter(x=>!x.role).length;
 if(all.length+missing>250)throw Error('Không đủ chỗ trong giới hạn 250 role của Discord.');
 return {matches,anchor,missing};
}
function signature(p){
 return JSON.stringify([p.anchor.id,p.matches.map(({item,role})=>[item.name,role?.id||null,role?.name||null])]);
}
async function getPlan(guild,anchorId){
 const bot=await guild.members.fetchMe({force:true});
 if(!bot.permissions.has(flags.ManageRoles))throw Error('Ám Vệ thiếu quyền Manage Roles (Quản lý vai trò).');
 const roles=await guild.roles.fetch();
 return plan(roles,bot,anchorId);
}
function paletteColors(item,enhanced){
 return enhanced?{primaryColor:item.primary,secondaryColor:item.secondary,tertiaryColor:null}:{primaryColor:item.primary};
}
function hasColor(role,item,enhanced){
 const c=role.colors;
 return (c?.primaryColor??role.color)===item.primary && (!enhanced||((c?.secondaryColor??null)===item.secondary&&(c?.tertiaryColor??null)===null));
}
async function apply(guild,p,enhanced,progress){
 const ids=[];
 for(const {item,role} of p.matches){
   const colors=paletteColors(item,enhanced);
   let actual=role;
   if(!actual){
     // New roles are cosmetic only; never grant server permissions.
     const createColors={primaryColor:item.primary};
     if(enhanced&&item.secondary!==null)createColors.secondaryColor=item.secondary;
     actual=await guild.roles.create({name:item.name,colors:createColors,permissions:0n,hoist:false,mentionable:false,reason});
     progress.created++;
   }else if(actual.name!==item.name||!hasColor(actual,item,enhanced)){
     await actual.edit({name:item.name,colors,reason});
     progress.edited++;
   }else progress.unchanged++;
   ids.push(actual.id);
 }
 // Move ONLY these 34 roles, one by one, directly below the chosen anchor.
 // Refetch after moving to respect Discord's real hierarchy and concurrent changes.
 let anchorId=p.anchor.id;
 for(const id of ids){
   const live=await guild.roles.fetch();
   const current=live.get(id),anchor=live.get(anchorId),bot=await guild.members.fetchMe();
   if(!current||!anchor||!current.editable||current.managed||current.comparePositionTo(bot.roles.highest)>=0||anchor.comparePositionTo(bot.roles.highest)>0||sensitive.some(f=>current.permissions.has(f)))throw Error('Thứ bậc hoặc quyền vừa thay đổi; dừng sắp xếp để bảo toàn role.');
   const target=anchor.position-(current.comparePositionTo(anchor)<0?1:0);
   if(target<1)throw Error('Không thể đặt role ở vị trí @everyone.');
   if(current.position!==target){
     await current.setPosition(target,{reason});
     progress.moved++;
   }
   anchorId=id;
 }
 const live=sorted(await guild.roles.fetch());
 const offset=live.findIndex(r=>r.id===p.anchor.id);
 const ok=offset>=0&&ids.every((id,i)=>live[offset+1+i]?.id===id);
 if(!ok)throw Error('Discord chưa xác nhận thứ tự cuối cùng. Có thể chạy lại lệnh để hoàn tất; không tạo trùng.');
}
async function handleArtistSetup(message){
 if(!/^avsetup(?:\s|$)/i.test(message.content))return false;
 if(message.author.bot)return true;
 const reply=content=>message.reply({content,allowedMentions});
 if(!message.guild||message.author.id!==message.guild.ownerId){await reply('Ấn lệnh này chỉ dành cho chủ máy chủ.');return true;}
 const args=message.content.trim().split(/\s+/);
 const anchorArg=args[2];
 const anchorMatch=anchorArg?.match(/^(?:<@&(\d{17,20})>|(\d{17,20}))$/);
 if(args[1]?.toLowerCase()!=='nghenhan'||args.length>3||(anchorArg&&!anchorMatch)){
   await reply('Dùng avsetup nghenhan hoặc avsetup nghenhan <ID role mốc>.');return true;
 }
 const gid=message.guild.id;
 if(busy.has(gid)||pending.has(gid)){await reply('Ám Vệ đang xử lý hoặc chờ xác nhận một danh bộ.');return true;}
 pending.add(gid);
 let preview;
 try{
   const p=await getPlan(message.guild,anchorMatch?.[1]||anchorMatch?.[2]);
   const enhanced=message.guild.features.includes('ENHANCED_ROLE_COLORS');
   const edits=p.matches.filter(({item,role})=>role&&(role.name!==item.name||!hasColor(role,item,enhanced))).length;
   const existing=p.matches.filter(x=>x.role).map(x=>safeText(x.role.name));
   const missing=p.matches.filter(x=>!x.role).map(x=>safeText(x.item.name));
   const content=[
    '## 「 藝 ︲ KHỞI TẠO DANH BỘ 」',
    'Giữ lại '+existing.length+' role · Tạo '+p.missing+' · Cần chỉnh tên/màu '+edits,
    'Vị trí: ngay dưới '+safeText(p.anchor.name)+' (ID '+p.anchor.id+').',
    'Thứ tự: Nghệ Nhân → Thượng → Trung → Hạ; 34 role.',
    enhanced?'Gradient đã mở khóa: 20 role Trung/Thượng được phối 2 màu.':'Chưa mở Enhanced Role Styles: chỉ đặt màu gốc; chạy lại khi mở khóa để thêm gradient.',
    'Role giữ lại: '+(existing.join(', ')||'Không có'),
    'Role tạo thêm: '+(missing.join(', ')||'Không có'),
    'Không xóa role, không đổi quyền, không gán role cho thành viên. Xác nhận trong 90 giây.'
   ].join('\n');
   const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('artist_apply').setLabel('Xác nhận đồng bộ').setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId('artist_cancel').setLabel('Hủy').setStyle(ButtonStyle.Secondary));
   // The maximum list fits in a single Discord message for this fixed catalog.
   preview=await message.reply({content,components:[row],allowedMentions});
   const i=await preview.awaitMessageComponent({filter:i=>i.user.id===message.author.id&&['artist_apply','artist_cancel'].includes(i.customId),time:90000}).catch(()=>null);
   if(!i){await preview.edit({content:'Đã hết thời gian xác nhận. Chưa thay đổi role nào.',components:[]});return true;}
   if(i.customId==='artist_cancel'){await i.update({content:'Đã hủy. Chưa thay đổi role nào.',components:[]});return true;}
   await i.update({content:'Ám Vệ đang đồng bộ role. Xin không sửa role trong lúc này.',components:[]});
   busy.add(gid);
   const progress={created:0,edited:0,unchanged:0,moved:0};
   try{
     const fresh=await getPlan(message.guild,p.anchor.id);
     if(signature(fresh)!==signature(p)||message.guild.features.includes('ENHANCED_ROLE_COLORS')!==enhanced||message.guild.ownerId!==message.author.id)throw Error('Danh sách role hoặc quyền đã thay đổi sau khi xem trước. Hãy gọi lại lệnh.');
     await apply(message.guild,fresh,enhanced,progress);
     await preview.edit({content:'## 「 藝 ︲ DANH BỘ ĐÃ ĐỒNG BỘ 」\nTạo mới: '+progress.created+' · Chỉnh sửa: '+progress.edited+' · Giữ nguyên: '+progress.unchanged+'\nĐã kiểm tra thứ tự 34 role. '+(enhanced?'Gradient đã áp dụng.':'Màu đơn đã áp dụng; mở Enhanced Role Styles để dùng gradient.'),components:[],allowedMentions});
   }catch(e){
     console.error('artist setup apply:',e);
     await preview.edit({content:'Đã dừng: '+safeText(e.message)+'\nĐã tạo '+progress.created+', sửa '+progress.edited+', di chuyển '+progress.moved+' role. Chạy lại avsetup nghenhan để tiếp tục; không xóa các role đã tạo.',components:[],allowedMentions});
   }finally{busy.delete(gid);}
 }catch(e){
   console.error('artist setup:',e);
   if(preview)await preview.edit({content:'Không thể đồng bộ: '+safeText(e.message),components:[],allowedMentions}).catch(()=>{});
   else await reply('Không thể đồng bộ: '+safeText(e.message)).catch(()=>{});
 }finally{pending.delete(gid);}
 return true;
}
module.exports={handleArtistSetup,catalog,plan,paletteColors,hasColor,apply};
