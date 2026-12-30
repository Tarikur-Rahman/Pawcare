using PawCare.Api.Modules.Shared;
namespace PawCare.Api.Modules.Appointments;
public sealed class BookingRepository(ModuleDb db)
{
    public Task<List<Dictionary<string,object?>>> Vets(CancellationToken ct)=>db.Query(@"
        SELECT u.user_id AS ""id"",p.display_name AS ""displayName"",NVL(h.opens,9) AS ""opens"",NVL(h.closes,17) AS ""closes"", NVL(h.days,'0123456') AS ""days"" FROM USERS u LEFT JOIN pc_hours h ON h.vet_id=u.user_id
        JOIN USER_PROFILES p ON p.user_id=u.user_id
        WHERE u.role='VET' AND u.status='ACTIVE' ORDER BY p.display_name FETCH FIRST 100 ROWS ONLY",null,ct);
    public Task<List<Dictionary<string,object?>>> List(long user,string role,CancellationToken ct)=>db.Query(@"
        SELECT a.appointment_id AS ""id"",a.pet_id AS ""petId"",a.vet_user_id AS ""vetId"",a.starts_at AS ""startsAt"",
        a.ends_at AS ""endsAt"",a.status,a.reason FROM APPOINTMENTS a JOIN PETS p ON p.pet_id=a.pet_id
        WHERE ((:role='OWNER' AND p.owner_user_id=:user_id) OR (:role='VET' AND a.vet_user_id=:user_id))
        ORDER BY a.starts_at DESC FETCH FIRST 100 ROWS ONLY",ModuleRules.P(("user_id",user),("role",role)),ct);

    public async Task<long> Book(long owner,long pet,long vet,DateTimeOffset start,DateTimeOffset end,string? reason,CancellationToken ct,long? existingId=null)=>
        await db.Transaction(async (conn,tx)=> {
            // Vet row is the serialization lock for bookings by all API instances.
            var vetRow=await db.One(@"SELECT user_id FROM USERS WHERE user_id=:id AND role='VET' AND status='ACTIVE'
                FOR UPDATE",ModuleRules.P(("id",vet)),ct,conn,tx);
            ModuleRules.Found(vetRow is not null);
            var hours=await db.One("SELECT opens,closes,days FROM pc_hours WHERE vet_id=:vet",ModuleRules.P(("vet",vet)),ct,conn,tx);
            if(hours!=null){
                var local=start.ToOffset(TimeSpan.FromHours(6));
                var midnight=new DateTimeOffset(local.Date,local.Offset);
                ModuleRules.Conflict(ModuleRules.Str(hours,"days").Contains(((int)local.DayOfWeek).ToString()) &&
                  local>=midnight.AddHours(ModuleRules.Id(hours,"opens")) && end<=midnight.AddHours(ModuleRules.Id(hours,"closes")),
                  "Choose a visit within this veterinarian’s available hours.");
            }
            var petRow=await db.One(@"SELECT pet_id FROM PETS WHERE pet_id=:pet AND owner_user_id=:owner
                AND status='ACTIVE' FOR UPDATE",ModuleRules.P(("pet",pet),("owner",owner)),ct,conn,tx);
            ModuleRules.Found(petRow is not null);
            var count=await db.Scalar(@"SELECT COUNT(*) FROM APPOINTMENTS
                WHERE (vet_user_id=:vet OR pet_id=:pet) AND appointment_id<>:excluded AND status IN ('REQUESTED','CONFIRMED')
                  AND starts_at<:ends_at AND ends_at>:starts_at",ModuleRules.P(("vet",vet),("pet",pet),("excluded",existingId??0),
                    ("starts_at",start),("ends_at",end)),ct,conn,tx);
            ModuleRules.Conflict(Convert.ToInt64(count)==0,"The veterinarian or pet already has an appointment at this time.");
            if(existingId is long id)
            {
                var changed=await db.Execute(@"UPDATE APPOINTMENTS SET starts_at=:start_at, ends_at=:end_at,
                    status='REQUESTED',reason=:reason,updated_at=SYSTIMESTAMP
                    WHERE appointment_id=:id AND pet_id=:pet AND vet_user_id=:vet
                    AND status IN ('REQUESTED','CONFIRMED') AND starts_at>SYSTIMESTAMP",
                    ModuleRules.P(("start_at",start),("end_at",end),("reason",reason),("id",id),("pet",pet),("vet",vet)),ct,conn,tx);
                ModuleRules.Conflict(changed==1,"This appointment cannot be rescheduled.");
                return id;
            }
            return await db.InsertId(@"INSERT INTO APPOINTMENTS(pet_id,vet_user_id,created_by_user_id,starts_at,ends_at,reason)
                VALUES (:pet,:vet,:owner,:starts_at,:ends_at,:reason)",
                ModuleRules.P(("pet",pet),("vet",vet),("owner",owner),("starts_at",start),
                    ("ends_at",end),("reason",reason)),"appointment_id",ct,conn,tx);
        },ct);

    // Return only free start times, never patient or booking details.
    public Task<List<Dictionary<string,object?>>> Slots(long vet,long pet,long owner,CancellationToken ct)=>
        db.Query(@"SELECT TO_CHAR(SYS_EXTRACT_UTC(slot_time),'YYYY-MM-DD') || 'T' ||
                TO_CHAR(SYS_EXTRACT_UTC(slot_time),'HH24:MI:SS') || 'Z' AS ""startsAt""
          FROM (SELECT FROM_TZ(CAST(TRUNC(CAST(SYSTIMESTAMP AT TIME ZONE 'Asia/Dhaka' AS DATE))
               + TRUNC((LEVEL-1)/48) + MOD(LEVEL-1,48)/48 AS TIMESTAMP),'Asia/Dhaka') slot_time
               FROM dual CONNECT BY LEVEL<=672) slots
          LEFT JOIN pc_hours h ON h.vet_id=:vet
          WHERE slot_time>SYSTIMESTAMP
            AND TO_NUMBER(TO_CHAR(slot_time,'HH24'))>=NVL(h.opens,9)
            AND TO_NUMBER(TO_CHAR(slot_time,'HH24'))<NVL(h.closes,17)
            AND INSTR(NVL(h.days,'0123456'),TO_CHAR(MOD(TRUNC(CAST(slot_time AS DATE))-TRUNC(CAST(slot_time AS DATE),'IW')+1,7)))>0
            AND EXISTS (SELECT 1 FROM USERS WHERE user_id=:vet AND role='VET' AND status='ACTIVE')
            AND EXISTS (SELECT 1 FROM PETS WHERE pet_id=:pet AND owner_user_id=:owner AND status='ACTIVE')
            AND NOT EXISTS (SELECT 1 FROM APPOINTMENTS a WHERE (a.pet_id=:pet OR a.vet_user_id=:vet)
              AND a.status IN ('REQUESTED','CONFIRMED')
              AND a.starts_at<slot_time+INTERVAL '30' MINUTE AND a.ends_at>slot_time)
          ORDER BY slot_time",ModuleRules.P(("vet",vet),("pet",pet),("owner",owner)),ct);

    public Task<int> Cancel(long user,long id,CancellationToken ct)=>db.Execute(@"
       UPDATE APPOINTMENTS SET status='CANCELLED',updated_at=SYSTIMESTAMP WHERE appointment_id=:id
         AND status IN ('REQUESTED','CONFIRMED') AND EXISTS
         (SELECT 1 FROM PETS p WHERE p.pet_id=APPOINTMENTS.pet_id AND p.owner_user_id=:user_id)",
        ModuleRules.P(("id",id),("user_id",user)),ct);
    public Task<int> VetConfirm(long vet,long id,CancellationToken ct)=>db.Execute(@"
        UPDATE APPOINTMENTS SET status='CONFIRMED',updated_at=SYSTIMESTAMP
        WHERE appointment_id=:id AND vet_user_id=:vet AND status='REQUESTED'",
        ModuleRules.P(("id",id),("vet",vet)),ct);
    public Task<int> VetTransition(long vet,long id,string target,string required,CancellationToken ct)=>db.Execute(@"
        UPDATE APPOINTMENTS SET status=:target,updated_at=SYSTIMESTAMP
        WHERE appointment_id=:id AND vet_user_id=:vet AND status=:required",
        ModuleRules.P(("target",target),("id",id),("vet",vet),("required",required)),ct);
}
