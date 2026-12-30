using PawCare.Api.Infrastructure.Storage;
using PawCare.Api.Common;
using PawCare.Api.Modules.Shared;
using static PawCare.Api.Modules.Shared.ModuleRules;
namespace PawCare.Api.Modules;

public static class Activity
{
    public sealed record Command(string Action,long Id,Dictionary<string,string> Values);
    public sealed record Option(string Action,string Label,long Id=0,string[]? Fields=null,Dictionary<string,string>? Defaults=null);
    public sealed record Card(string Title,string Detail,params Option[] Actions){ public long[] Photos {get;init;}=[]; }

    public static void MapActivity(this IEndpointRouteBuilder app)
    {
        var g=app.MapGroup("/api/v1/activity").RequireAuthorization();
        g.MapGet("/{area}/{target:long}",Read);
        foreach(var section in new[]{"goods","reviews","lost","adopt"})
            g.MapGet("/"+section+"/{target:long}",(long target,HttpContext c,ModuleDb db,IConfiguration cfg,CancellationToken ct)=>
                Read(section,target,c,db,cfg,ct)).AllowAnonymous();
        g.MapGet("/photo/{id:long}",async(long id,ModuleDb db,IServiceProvider services,CancellationToken ct)=>{
            var row=await db.One(@"SELECT f.object_key,f.mime_type FROM file_assets f JOIN pc_photos x ON x.file_id=f.file_id
                WHERE f.file_id=:id AND f.deleted_at IS NULL AND f.scan_status='SAFE' AND f.access_policy='PUBLIC_APPROVED'
                AND f.exif_stripped=1 AND f.mime_type IN ('image/png','image/jpeg','image/webp')
                AND ((x.topic='goods' AND EXISTS(SELECT 1 FROM pc_goods g WHERE g.id=x.target AND g.state='AVAILABLE' AND g.seller=f.owner_user_id))
                  OR (x.topic='lost' AND EXISTS(SELECT 1 FROM lost_found_posts l WHERE l.post_id=x.target AND l.status='OPEN' AND l.poster_id=f.owner_user_id)))",
                P(("id",id)),ct);
            Found(row!=null);
            var store=services.GetService<IObjectStorage>();
            if(store==null)return Results.StatusCode(503);
            return Results.Stream(await store.OpenQuarantinedReadAsync(Str(row,"object_key"),ct),Str(row,"mime_type"));
        }).AllowAnonymous();
        g.MapPost("/",Write);
        Sandbox.Map(app);
    }
    static async Task<IResult> Read(string area,long target,HttpContext ctx,ModuleDb db,IConfiguration config,CancellationToken ct)
    {
        var guest=ctx.User.Identity?.IsAuthenticated!=true;
        if(guest&&area is not ("goods" or "reviews" or "lost" or "adopt"))return Results.Unauthorized();
        var u=guest?0:UserId(ctx.User);
        var owner=ctx.User.IsInRole("OWNER");
        var admin=ctx.User.IsInRole("ADMIN");
        var cards=new List<Card>();
        var user=P(("u",u));
        var pair=P(("u",u),("id",target));
        Option message(string type,long id)=>new(type,"Send message",id,["Message"]);
        string money(Dictionary<string,object?> row,string key)=>$"{Str(row,"currency")} {Id(row,key)/100m:0.00}";
        switch(area)
        {
            case "hours" when ctx.User.IsInRole("VET"):
                var h=await db.One("SELECT opens,closes,days FROM pc_hours WHERE vet_id=:u",user,ct);
                string val(string key,string fallback)=>h==null?fallback:Str(h,key);
                cards.Add(new("Weekly schedule","Dhaka time · Sunday is 0 and Saturday is 6. Enter working days together, e.g. 01234 for Sunday through Thursday. Existing visits remain booked.",
                    new Option("hours","Save hours",0,["Open","Close","Days"],new(){["Open"]=val("opens","9"),["Close"]=val("closes","17"),["Days"]=val("days","0123456")})));
                break;
            case "goods":
            case "moderate" when admin:
                string[] fields=["Title","Category","Condition","Price BDT","Description"];
                if(area=="goods"&&owner)cards.Add(new("Sell pet supplies","List accessories, bedding or equipment. No animals. Sales use local pickup and payment at handover.",new Option("create","List an item",0,fields)));
                
                var goods=await db.Query(@"SELECT g.*,p.display_name,(SELECT LISTAGG(TO_CHAR(x.file_id),',') WITHIN GROUP (ORDER BY x.file_id)
                    FROM pc_photos x JOIN file_assets f ON f.file_id=x.file_id WHERE x.target=g.id AND x.topic='goods' AND f.exif_stripped=1 AND f.scan_status='SAFE' AND f.access_policy='PUBLIC_APPROVED' AND f.deleted_at IS NULL AND g.state='AVAILABLE') photo_ids,(SELECT MAX(message) KEEP(DENSE_RANK LAST ORDER BY id) FROM pc_notes WHERE topic='REPORT' AND ref_id=g.id) report_reason,(SELECT ROUND(AVG(r.rating),1) FROM pc_goods r WHERE r.seller=g.seller) stars
                    FROM pc_goods g JOIN user_profiles p ON p.user_id=g.seller WHERE "+
                    (area=="moderate"?"g.state IN ('REVIEW','AVAILABLE')":"g.state='AVAILABLE' OR g.seller=:u OR g.buyer=:u")+
                    " ORDER BY g.id DESC FETCH FIRST 150 ROWS ONLY",area=="moderate"?null:user,ct);
                foreach(var row in goods)
                {
                    string v(string k)=>Str(row,k);
                    var id=Id(row,"id");var state=v("state");
                    var options=new List<Option>();
                    if(area=="moderate"){
                        if(state=="REVIEW")options.Add(new("approve","Approve",id,[],new(){["Revision"]=v("revision")}));
                        options.Add(new("remove","Remove",id));
                    }else if(!owner){ /* Read-only public listing. */ }
                    else if(Id(row,"seller")==u){
                        if(state is "REVIEW" or "AVAILABLE"){
                            options.Add(new("goodsphoto","Add photos",id,["Photos"]));
                            options.Add(new("edit","Edit",id,fields,new(){["Title"]=v("title"),["Category"]=v("category"),["Condition"]=v("item_condition"),["Price BDT"]=v("price"),["Description"]=v("details")}));
                            options.Add(new("delete","Delete listing",id));
                        }
                        if(state=="RESERVED"){options.Add(message("goods",id));options.Add(new("release","Release reservation",id));}
                    }else if(state=="AVAILABLE"){
                        options.Add(new("reserve","Reserve for pickup",id,[],new(){["Revision"]=v("revision")}));
                        options.Add(message("goods",id));options.Add(new("report","Report",id,["Reason"]));
                    }else if(state=="RESERVED"){
                        options.Add(message("goods",id));options.Add(new("receive","Confirm receipt",id));options.Add(new("release","Cancel reservation",id));
                    }else if(state=="SOLD"&&v("rating")=="")options.Add(new("rate","Review seller",id,["Stars","Review"]));
                    cards.Add(new(v("title")+" · ৳"+v("price"),$"{state} · {v("category")} · {v("item_condition")} · {v("display_name")} {v("stars")}\n{v("details")}\n{v("feedback")}",options.ToArray()){Photos=v("photo_ids").Split(',',StringSplitOptions.RemoveEmptyEntries).Select(long.Parse).ToArray()});
                    if(area=="moderate"&&v("report_reason")!="")cards.Add(new("Report for "+v("title"),v("report_reason")));
                }
                break;
            case "inbox" when owner:
                foreach(var n in await db.Query(@"SELECT n.*,p.display_name FROM pc_notes n JOIN user_profiles p ON p.user_id=n.sender
                    WHERE sender=:u OR recipient=:u ORDER BY n.id DESC FETCH FIRST 100 ROWS ONLY",user,ct))
                    cards.Add(new($"{Str(n,"topic")} #{n["REF_ID"]} · {Str(n,"display_name")}",Str(n,"message"),
                        Id(n,"recipient")==u?[message("reply",Id(n,"id"))]:[]));
                break;
            case "lost":
            case "adopt":
                if(area=="lost"){
                    var images=await db.Query(@"SELECT x.file_id FROM pc_photos x JOIN file_assets f ON f.file_id=x.file_id JOIN lost_found_posts l ON l.post_id=x.target
                       WHERE x.topic='lost' AND x.target=:id AND l.status='OPEN' AND f.exif_stripped=1 AND f.scan_status='SAFE' AND f.access_policy='PUBLIC_APPROVED' AND f.deleted_at IS NULL",P(("id",target)),ct);
                    if(images.Count>0)cards.Add(new("Report photos",""){Photos=images.Select(x=>Id(x,"file_id")).ToArray()});
                }
                if(guest){cards.Add(new("Sign in as an owner","Use your account to start a private conversation."));break;}
                var contact=await db.One(area=="lost"?
                    "SELECT poster_id person FROM lost_found_posts WHERE post_id=:id AND status='OPEN'":
                    "SELECT creator_id person FROM adoption_listings WHERE adoption_id=:id AND status IN ('PUBLISHED','MATCHED')",P(("id",target)),ct);
                if(owner&&contact!=null&&Id(contact,"person")!=u)cards.Add(new("Contact the owner","Replies appear in your private inbox.",message(area,target)));
                break;
            case "reports" when owner:
                foreach(var r in await db.Query("SELECT post_id,species,category,status,general_area,description,public_summary FROM lost_found_posts WHERE poster_id=:u AND status IN ('DRAFT','OPEN') ORDER BY post_id DESC",user,ct)){
                    var id=Id(r,"post_id");
                    var opts=new List<Option>{new("lostphoto","Add photos",id,["Photos"]),new("close","Remove report",id)};
                    opts.Add(new("summary","Set public description",id,["Public summary"],new(){["Public summary"]=Str(r,"public_summary")}));
                    if(Str(r,"status")=="OPEN"){
                        opts.Add(new("update","Edit report",id,["Area","Description"],new(){["Area"]=Str(r,"general_area"),["Description"]=Str(r,"description")}));
                        opts.Add(new("reunite","Mark reunited",id));
                    }
                    cards.Add(new($"{r["CATEGORY"]} · {r["SPECIES"]} #{id}",Str(r,"general_area"),opts.ToArray()));
                }
                break;
            case "visits" when owner:
                foreach(var r in await db.Query(@"SELECT a.appointment_id,a.vet_user_id,p.name,s.state sandbox_state,TO_CHAR(a.starts_at AT TIME ZONE 'Asia/Dhaka','DD Mon HH24:MI') visit_time
                    FROM appointments a JOIN pets p ON p.pet_id=a.pet_id
                    LEFT JOIN pc_sandbox s ON s.kind='visitpay' AND s.target=a.appointment_id AND s.actor=:u WHERE p.owner_user_id=:u AND a.status='CONFIRMED'
                    AND a.starts_at>SYSTIMESTAMP ORDER BY a.starts_at",user,ct)){
                    var visitTest=Str(r,"sandbox_state");
                    var fee=config.GetValue<int>($"VetDirectory:{r["VET_USER_ID"]}:FeeBdt");
                    cards.Add(new("Reminder · "+Str(r,"name"),Str(r,"visit_time")+" Dhaka"+(visitTest!=""?" · Sandbox "+visitTest:"")+(fee>0?" · ৳"+fee:""),visitTest!="VERIFIED"&&fee>0&&Sandbox.Enabled(config)?[new("visitpay","Test payment",Id(r,"appointment_id"))]:[]));
                }
                break;
            case "invoice" when owner:
                var order=await db.One("SELECT * FROM orders WHERE order_id=:id AND user_id=:u",pair,ct);
                Found(order!=null);
                var status=Str(order,"status");
                var buttons=new List<Option>();
                var test=await db.One("SELECT state FROM pc_sandbox WHERE kind='orderpay' AND target=:id AND actor=:u",pair,ct);
                if(test!=null)cards.Add(new("Sandbox · "+Str(test,"state"),"Test only. No real payment has been collected."));
                if((test==null||Str(test,"state")!="VERIFIED")&&status=="PLACED"&&Str(order,"payment_choice")!="COD"&&Str(order,"currency")=="BDT"&&Sandbox.Enabled(config))buttons.Add(new("orderpay","Test payment",target));
                if(status=="SHIPPED")buttons.Add(new("delivered","Confirm delivery",target));
                var ret=await db.One("SELECT state FROM pc_returns WHERE order_id=:id",P(("id",target)),ct);
                if(status=="DELIVERED"&&ret==null)buttons.Add(new("return","Request return / refund",target,["Reason"]));
                cards.Add(new("Invoice "+Str(order,"order_number"),$"{status} · {Str(order,"payment_choice")}\nSubtotal {money(order,"subtotal_minor")} · Delivery {money(order,"shipping_minor")} · Discount {money(order,"discount_minor")} · Tax {money(order,"tax_minor")}\nTotal {money(order,"total_minor")}"+(ret==null?"":"\nReturn · "+Str(ret,"state")),buttons.ToArray()));
                foreach(var line in await db.Query(@"SELECT i.*,r.rating FROM order_items i LEFT JOIN product_reviews r ON i.order_item_id=r.order_item_id
                    WHERE i.order_id=:id",P(("id",target)),ct))
                    cards.Add(new(Str(line,"title_snapshot"),$"{line["QUANTITY"]} × {money(line,"unit_price_minor")} · {money(line,"line_total_minor")}",
                        status=="DELIVERED"&&line["RATING"]==null?[new("review","Review product",Id(line,"order_item_id"),["Stars","Review"])]:[]));
                break;
            case "shipping" when admin:
                foreach(var r in await db.Query("SELECT order_id,order_number,payment_choice,status FROM orders WHERE status='PAID' OR (status='PLACED' AND payment_choice='COD') ORDER BY order_id FETCH FIRST 100 ROWS ONLY",null,ct))
                    cards.Add(new(Str(r,"order_number"),Str(r,"status")+" · "+Str(r,"payment_choice"),new Option("ship","Ship order",Id(r,"order_id"),["Carrier","Tracking"])));
                break;
            case "returns" when admin:
                foreach(var r in await db.Query("SELECT * FROM pc_returns WHERE state='REQUESTED'",null,ct))
                    cards.Add(new("Return · Order #"+r["ORDER_ID"],Str(r,"reason"),new Option("accept","Accept return",Id(r,"order_id")),new Option("decline","Decline return",Id(r,"order_id"))));
                foreach(var r in await db.Query("SELECT * FROM product_reviews WHERE status='PENDING_REVIEW'",null,ct))
                    cards.Add(new("Review · "+r["RATING"]+" stars",Str(r,"review_text"),new Option("publish","Publish",Id(r,"review_id")),new Option("reject","Reject",Id(r,"review_id"))));
                break;
            case "reviews":
                foreach(var r in await db.Query("SELECT rating,review_text FROM product_reviews WHERE product_id=:id AND status='PUBLISHED' ORDER BY review_id DESC FETCH FIRST 50 ROWS ONLY",P(("id",target)),ct))
                    cards.Add(new(r["RATING"]+" stars",Str(r,"review_text")));
                break;
            default:Found(false);break;
        }
        return ApiResponses.Ok(ctx,cards);
    }

    static async Task<IResult> Write(Command cmd,HttpContext ctx,ModuleDb db,IConfiguration config,CancellationToken ct)
    {
        var u=UserId(ctx.User);var id=cmd.Id;var action=cmd.Action;
        Check(cmd.Values is {Count: <=12} && id>=0);
        string field(string name,int max=700)=>Text(cmd.Values.GetValueOrDefault(name),max,name);
        int number(string name,int min,int max){
            Check(int.TryParse(field(name,10),out var n)&&n>=min&&n<=max,name,$"Enter a number between {min} and {max}.");
            return n;
        }
        var role=action switch{
            "hours"=>"VET",
            "ship" or "approve" or "remove" or "accept" or "decline" or "publish" or "reject"=>"ADMIN",
            _=>"OWNER"
        };
        Found(ctx.User.IsInRole(role));
        var pair=P(("u",u),("id",id));
        var key=P(("id",id));
        int changed;
        switch(action)
        {
            case "ship":
                var service=ctx.RequestServices.GetRequiredService<Fulfillment.FulfillmentService>();
                return ApiResponses.Ok(ctx,await service.Ship(ctx.User,id,new(field("Carrier",100),field("Tracking",160)),ct));
            case "visitpay":case "orderpay":
                return ApiResponses.Ok(ctx,await Sandbox.Start(db,config,action,id,u,ct));
            case "hours":
                var start=number("Open",0,23);var end=number("Close",1,24);var days=field("Days",7);
                Check(end>start&&days.All(x=>x is >= '0' and <= '6')&&days.Distinct().Count()==days.Length,"Days","Check hours and use unique day numbers from 0 to 6.");
                changed=await db.Transaction(async(c,t)=>{
                    await db.One("SELECT user_id FROM users WHERE user_id=:u FOR UPDATE",P(("u",u)),ct,c,t);
                    return await db.Execute(@"MERGE INTO pc_hours h USING (SELECT :u vet_id FROM dual) v ON(v.vet_id=h.vet_id)
                       WHEN MATCHED THEN UPDATE SET opens=:a,closes=:b,days=:d WHEN NOT MATCHED THEN INSERT(vet_id,opens,closes,days) VALUES(:u,:a,:b,:d)",
                       P(("u",u),("a",start),("b",end),("d",days)),ct,c,t);
                },ct);break;
            case "create":case "edit":
                var values=P(("u",u),("title",field("Title",160)),("cat",field("Category",60)),("cond",field("Condition",40)),("price",number("Price BDT",1,10000000)),("details",field("Description",800)));
                changed=action=="create"?await db.Execute(@"INSERT INTO pc_goods(seller,title,category,item_condition,price,details) VALUES(:u,:title,:cat,:cond,:price,:details)",values,ct):
                    await db.Execute(@"UPDATE pc_goods SET state='REVIEW',revision=revision+1,title=:title,category=:cat,item_condition=:cond,price=:price,details=:details
                      WHERE id=:id AND seller=:u AND state IN ('REVIEW','AVAILABLE')",[..values,("id",id)],ct);
                break;
            case "approve":changed=await db.Execute("UPDATE pc_goods SET state='AVAILABLE' WHERE id=:id AND state='REVIEW' AND revision=:rev",[..key,("rev",number("Revision",1,int.MaxValue))],ct);break;
            case "remove":changed=await db.Execute("UPDATE pc_goods SET state='REMOVED' WHERE id=:id AND state IN ('REVIEW','AVAILABLE')",key,ct);break;
            case "delete":changed=await db.Execute("UPDATE pc_goods SET state='REMOVED' WHERE id=:id AND seller=:u AND state IN ('REVIEW','AVAILABLE')",pair,ct);break;
            case "reserve":changed=await db.Execute("UPDATE pc_goods SET state='RESERVED',buyer=:u WHERE id=:id AND revision=:rev AND seller<>:u AND state='AVAILABLE'",[..pair,("rev",number("Revision",1,int.MaxValue))],ct);break;
            case "release":changed=await db.Execute("UPDATE pc_goods SET state='AVAILABLE',buyer=NULL,revision=revision+1 WHERE id=:id AND (seller=:u OR buyer=:u) AND state='RESERVED'",pair,ct);break;
            case "receive":changed=await db.Execute("UPDATE pc_goods SET state='SOLD' WHERE id=:id AND buyer=:u AND state='RESERVED'",pair,ct);break;
            case "rate":changed=await db.Execute("UPDATE pc_goods SET rating=:stars,feedback=:feedback WHERE id=:id AND buyer=:u AND state='SOLD' AND rating IS NULL",
                [..pair,("stars",number("Stars",1,5)),("feedback",field("Review",500))],ct);break;
            case "report":
                changed=await db.Transaction(async(c,t)=>{
                    var n=await db.Execute("UPDATE pc_goods SET state='REVIEW' WHERE id=:id AND seller<>:u AND state='AVAILABLE'",pair,ct,c,t);
                    if(n==1)await db.Execute("INSERT INTO pc_notes(topic,ref_id,sender,recipient,message) VALUES('REPORT',:id,:u,:u,:reason)",[..pair,("reason",field("Reason"))],ct,c,t);
                    return n;
                },ct);break;
            case "lost":case "adopt":case "goods":case "reply":
                var source=action switch{
                    "lost"=>"SELECT 'lost',post_id,:u,poster_id,:msg FROM lost_found_posts WHERE post_id=:id AND poster_id<>:u AND status='OPEN'",
                    "adopt"=>"SELECT 'adopt',adoption_id,:u,creator_id,:msg FROM adoption_listings WHERE adoption_id=:id AND creator_id<>:u AND status IN ('PUBLISHED','MATCHED')",
                    "goods"=>"SELECT 'goods',id,:u,CASE WHEN seller=:u THEN buyer ELSE seller END,:msg FROM pc_goods WHERE id=:id AND ((state='AVAILABLE' AND seller<>:u) OR (state='RESERVED' AND (seller=:u OR buyer=:u)))",
                    _=>"SELECT topic,ref_id,:u,sender,:msg FROM pc_notes WHERE id=:id AND recipient=:u AND sender<>:u"
                };
                changed=await db.Execute("INSERT INTO pc_notes(topic,ref_id,sender,recipient,message) "+source,[..pair,("msg",field("Message"))],ct);break;
            case "goodsphoto":case "lostphoto":
                var files=field("Photos",160).Split(',').Distinct().ToArray();
                Check(files.Length is >0 and <=5,"Photos");
                var topic=action=="goodsphoto"?"goods":"lost";
                changed=await db.Transaction(async(c,t)=>{
                    Found(await db.One(topic=="goods"?"SELECT id FROM pc_goods WHERE id=:id AND seller=:u AND state IN ('REVIEW','AVAILABLE') FOR UPDATE":
                        "SELECT post_id FROM lost_found_posts WHERE post_id=:id AND poster_id=:u AND status IN ('DRAFT','OPEN') FOR UPDATE",pair,ct,c,t)!=null);
                    var count=await db.Scalar("SELECT COUNT(*) FROM pc_photos WHERE topic=:kind AND target=:id",P(("kind",topic),("id",id)),ct,c,t);
                    Check(Convert.ToInt32(count)+files.Length<=5,"Photos","Up to five photos per listing.");
                    foreach(var file in files){
                        Check(long.TryParse(file,out var f)&&f>0,"Photos");
                        Conflict(await db.Execute(@"INSERT INTO pc_photos(topic,target,file_id) SELECT :kind,:id,file_id FROM file_assets
                          WHERE owner_user_id=:u AND file_id=:f AND deleted_at IS NULL AND access_policy='PRIVATE' AND scan_status='PENDING'
                          AND mime_type IN ('image/jpeg','image/png','image/webp')",[..pair,("kind",topic),("f",f)],ct,c,t)==1);
                    }
                    return 1;
                },ct);break;
            case "close":changed=await db.Execute("UPDATE lost_found_posts SET status='REMOVED' WHERE post_id=:id AND poster_id=:u AND status IN ('OPEN','DRAFT')",pair,ct);break;
            case "summary":changed=await db.Execute("UPDATE lost_found_posts SET public_summary=:txt,status='DRAFT',published_at=NULL,reviewed_by_user_id=NULL WHERE post_id=:id AND poster_id=:u AND status IN ('DRAFT','OPEN')",
                [..pair,("txt",field("Public summary"))],ct);break;
            case "update":changed=await db.Execute("UPDATE lost_found_posts SET general_area=:area,description=:details,status='DRAFT',published_at=NULL,reviewed_by_user_id=NULL WHERE post_id=:id AND poster_id=:u AND status='OPEN'",
                [..pair,("area",field("Area",160)),("details",Text(cmd.Values.GetValueOrDefault("Description"),4000,"Description",10))],ct);break;
            case "reunite":changed=await db.Execute("UPDATE lost_found_posts SET status='REUNITED' WHERE post_id=:id AND poster_id=:u AND status='OPEN' AND NOT EXISTS(SELECT 1 FROM reunification_claims WHERE post_id=:id AND status IN ('SUBMITTED','VERIFYING','VERIFIED'))",pair,ct);break;
            case "delivered":
                changed=await db.Transaction(async(c,t)=>{
                    Conflict(await db.Execute("UPDATE orders SET status='DELIVERED',updated_at=SYSTIMESTAMP WHERE order_id=:id AND user_id=:u AND status='SHIPPED'",pair,ct,c,t)==1);
                    Conflict(await db.Execute("UPDATE shipments SET status='DELIVERED',delivered_at=SYSTIMESTAMP WHERE order_id=:id AND status='SHIPPED'",key,ct,c,t)>0);
                    return 1;
                },ct);break;
            case "return":changed=await db.Execute("INSERT INTO pc_returns(order_id,reason) SELECT order_id,:reason FROM orders WHERE order_id=:id AND user_id=:u AND status='DELIVERED' AND NOT EXISTS (SELECT 1 FROM pc_returns WHERE order_id=:id)",[..pair,("reason",field("Reason"))],ct);break;
            case "accept":case "decline":changed=await db.Execute("UPDATE pc_returns SET state=:s,updated_at=SYSTIMESTAMP WHERE order_id=:id AND state='REQUESTED'",[..key,("s",action=="accept"?"ACCEPTED":"DECLINED")],ct);break;
            case "review":changed=await db.Execute(@"INSERT INTO product_reviews(product_id,buyer_id,order_item_id,rating,review_text)
                SELECT i.product_id,:u,i.order_item_id,:stars,:txt FROM order_items i JOIN orders o ON o.order_id=i.order_id
                WHERE i.order_item_id=:id AND o.user_id=:u AND o.status='DELIVERED' AND NOT EXISTS (SELECT 1 FROM product_reviews WHERE order_item_id=:id)",
                [..pair,("stars",number("Stars",1,5)),("txt",field("Review"))],ct);break;
            case "publish":case "reject":changed=await db.Execute("UPDATE product_reviews SET moderated_by_user_id=:u,moderated_at=SYSTIMESTAMP,status=:s WHERE review_id=:id AND status='PENDING_REVIEW'",[..pair,("s",action=="publish"?"PUBLISHED":"REJECTED")],ct);break;
            default:return Results.NotFound();
        }
        Conflict(changed==1);
        return ApiResponses.Ok(ctx,new {saved=true});
    }
}
