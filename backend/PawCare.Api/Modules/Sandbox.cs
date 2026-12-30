using System.Globalization;
using System.Text.Json;
using PawCare.Api.Modules.Shared;
using static PawCare.Api.Modules.Shared.ModuleRules;
namespace PawCare.Api.Modules;

// Test transactions are isolated from PAYMENTS, ORDERS and real fulfillment.
public static class Sandbox
{
    const string Host="sandbox.sslcommerz.com";
    static readonly HttpClient Client=new(new HttpClientHandler{AllowAutoRedirect=false})
        {BaseAddress=new Uri("https://"+Host+"/"),Timeout=TimeSpan.FromSeconds(10)};
    public static bool Enabled(IConfiguration cfg)=>cfg.GetValue<bool>("Sandbox:Enabled")&&
        !string.IsNullOrWhiteSpace(cfg["Sandbox:StoreId"])&&!string.IsNullOrWhiteSpace(cfg["Sandbox:Secret"])&&
        Uri.TryCreate(cfg["Sandbox:Callback"],UriKind.Absolute,out var uri)&&uri.Scheme=="https"&&
        uri.AbsolutePath=="/api/v1/sandbox/result"&&uri.UserInfo==""&&uri.Query==""&&uri.Fragment=="";
    public static async Task<object> Start(ModuleDb db,IConfiguration cfg,string kind,long id,long actor,CancellationToken ct)
    {
        Check(Enabled(cfg),"sandbox","Sandbox checkout is unavailable.");
        var row=await db.One(kind=="orderpay"?
          "SELECT total_minor FROM orders WHERE order_id=:id AND user_id=:u AND currency='BDT' AND status='PLACED' AND payment_choice='UNPAID'":
          "SELECT a.vet_user_id FROM appointments a JOIN pets p ON p.pet_id=a.pet_id WHERE a.appointment_id=:id AND p.owner_user_id=:u AND a.status='CONFIRMED'",
          P(("id",id),("u",actor)),ct);
        Found(row!=null);
        var amount=kind=="orderpay"?Id(row,"total_minor"):100L*cfg.GetValue<int>($"VetDirectory:{row["VET_USER_ID"]}:FeeBdt");
        Check(amount>=1000,"amount","Minimum test payment is ৳10.");
        var reference=Guid.NewGuid().ToString("N")[..30];
        var args=P(("a",actor),("i",id),("k",kind));
        await db.Execute("DELETE FROM pc_sandbox WHERE actor=:a AND target=:i AND kind=:k AND state='PENDING' AND created_at<SYSTIMESTAMP-INTERVAL '1' HOUR",args,ct);
        var existing=await db.One("SELECT state FROM pc_sandbox WHERE actor=:a AND target=:i AND kind=:k",args,ct);
        Conflict(existing==null,existing!=null&&Str(existing,"state")=="VERIFIED"?"Sandbox transaction already verified. No real funds collected.":"A test transaction is pending. Unverified tests can be retried after one hour.");
        await db.Execute("INSERT INTO pc_sandbox(ref,kind,target,actor,amount) VALUES(:r,:k,:i,:a,:m)",[..args,("r",reference),("m",amount)],ct);
        var callback=cfg["Sandbox:Callback"]!;
        using var form=new FormUrlEncodedContent(new Dictionary<string,string>{
            ["store_id"]=cfg["Sandbox:StoreId"]!,["store_passwd"]=cfg["Sandbox:Secret"]!,
            ["total_amount"]=(amount/100m).ToString("F2",CultureInfo.InvariantCulture),["currency"]="BDT",["tran_id"]=reference,
            ["success_url"]=callback,["fail_url"]=callback,["cancel_url"]=callback,["ipn_url"]=callback,
            ["cus_name"]="PawCare Test",["cus_email"]="sandbox@example.com",["cus_add1"]="Test address",
            ["cus_city"]="Dhaka",["cus_country"]="Bangladesh",["cus_phone"]="01700000000",["shipping_method"]="NO",
            ["product_name"]="PawCare sandbox",["product_category"]="Pet care",["product_profile"]="general"
        });
        using var response=await Client.PostAsync("gwprocess/v4/api.php",form,ct);
        using var json=JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        Conflict(response.IsSuccessStatusCode&&Value(json.RootElement,"status")=="SUCCESS","Sandbox checkout was not accepted.");
        var url=Value(json.RootElement,"GatewayPageURL");
        Conflict(Uri.TryCreate(url,UriKind.Absolute,out var link)&&link.Scheme=="https"&&link.Host==Host&&link.IsDefaultPort&&link.UserInfo=="","Invalid sandbox destination.");
        return new {checkoutUrl=url};
    }
    static string Value(JsonElement json,string key)=>json.TryGetProperty(key,out var x)?x.ToString():"";
    public static bool Matches(JsonElement json,string reference,string validation,long amount)=>
        Value(json,"status") is "VALID" or "VALIDATED" && Value(json,"tran_id")==reference &&
        Value(json,"val_id")==validation&&Value(json,"currency")=="BDT"&&Value(json,"risk_level")=="0"&&
        decimal.TryParse(Value(json,"amount"),NumberStyles.AllowDecimalPoint,CultureInfo.InvariantCulture,out var paid)&&paid==amount/100m;
    public static void Map(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/v1/sandbox/result",async (HttpContext ctx,ModuleDb db,IConfiguration cfg,CancellationToken ct)=>{
            if(!Enabled(cfg)||ctx.Request.ContentLength is null or >32768||!ctx.Request.HasFormContentType)return Results.BadRequest();
            var form=await ctx.Request.ReadFormAsync(ct);
            var validation=form["val_id"].ToString();var reference=form["tran_id"].ToString();
            if(reference.Length!=30||validation.Length is <1 or >100)return Results.Text("Test payment was not verified. No real payment was made.");
            var arg=P(("r",reference));
            var row=await db.One("SELECT amount,state,validation_id FROM pc_sandbox WHERE ref=:r",arg,ct);
            if(row==null)return Results.BadRequest();
            if(Str(row,"state")=="VERIFIED")return Str(row,"validation_id")==validation?Results.Ok():Results.BadRequest();
            using var query=new FormUrlEncodedContent(new Dictionary<string,string>{
                ["store_id"]=cfg["Sandbox:StoreId"]!,["store_passwd"]=cfg["Sandbox:Secret"]!,["val_id"]=validation,["format"]="json"});
            JsonDocument result;
            try{
                using var response=await Client.GetAsync("validator/api/validationserverAPI.php?"+await query.ReadAsStringAsync(ct),ct);
                if(!response.IsSuccessStatusCode)return Results.StatusCode(502);
                result=JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            }catch(Exception e)when(e is HttpRequestException or JsonException or TaskCanceledException){return Results.StatusCode(502);}
            using(result){
                if(!Matches(result.RootElement,reference,validation,Id(row,"amount")))return Results.BadRequest();
                await db.Execute("UPDATE pc_sandbox SET state='VERIFIED',validation_id=:v WHERE ref=:r AND state='PENDING'",[..arg,("v",validation)],ct);
                return Results.Text("Sandbox verification complete. No real funds were collected. Return to PawCare.");
            }
        }).AllowAnonymous();
    }
}
