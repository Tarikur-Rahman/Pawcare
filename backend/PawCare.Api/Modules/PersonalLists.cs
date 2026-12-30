using PawCare.Api.Common;
using PawCare.Api.Modules.Shared;

namespace PawCare.Api.Modules;

public static class PersonalLists
{
    public static void MapPersonalLists(this IEndpointRouteBuilder app)
    {
        var group=app.MapGroup("/api/v1").RequireAuthorization("OwnerOnly");
        group.MapGet("/adoptions/mine",async (HttpContext c,ModuleDb db,CancellationToken ct)=>
            ApiResponses.Ok(c,await db.Query(@"
                SELECT adoption_id AS ""id"",title,status FROM ADOPTION_LISTINGS WHERE creator_id=:actor
                ORDER BY adoption_id DESC FETCH FIRST 100 ROWS ONLY",
                ModuleRules.P(("actor",ModuleRules.UserId(c.User))),ct)));
        group.MapGet("/adoptions/requests",async (HttpContext c,ModuleDb db,CancellationToken ct)=>
            ApiResponses.Ok(c,await db.Query(@"
                SELECT a.application_id AS ""id"",a.adoption_id AS ""listingId"",l.title,a.status,a.submitted_at AS ""submittedAt""
                FROM ADOPTION_APPLICATIONS a JOIN ADOPTION_LISTINGS l ON l.adoption_id=a.adoption_id
                WHERE a.applicant_id=:actor ORDER BY a.application_id DESC FETCH FIRST 100 ROWS ONLY",
                ModuleRules.P(("actor",ModuleRules.UserId(c.User))),ct)));
        group.MapGet("/marketplace/pets/mine",async (HttpContext c,ModuleDb db,CancellationToken ct)=>
            ApiResponses.Ok(c,await db.Query(@"
                SELECT sale_listing_id AS ""id"",title,status FROM PET_SALE_LISTINGS WHERE seller_id=:actor
                ORDER BY sale_listing_id DESC FETCH FIRST 100 ROWS ONLY",
                ModuleRules.P(("actor",ModuleRules.UserId(c.User))),ct)));
        if(app.ServiceProvider.GetRequiredService<IHostEnvironment>().IsDevelopment() &&
           app.ServiceProvider.GetRequiredService<IConfiguration>().GetValue<bool>("Demo:Enabled"))
            app.MapGet("/api/v1/demo",async (HttpContext c,ModuleDb db,CancellationToken ct)=>
                ApiResponses.Ok(c,await db.Query(@"SELECT photo AS ""photo"",category AS ""category"",title AS ""title"",
                  description AS ""description"",detail AS ""detail"",price_bdt AS ""price""
                  FROM PAWCARE_DEMO_CARDS ORDER BY photo",null,ct))).AllowAnonymous();
    }
}
