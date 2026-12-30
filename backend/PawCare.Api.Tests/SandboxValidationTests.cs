using System.Text.Json;
using PawCare.Api.Modules;
using Xunit;

public class SandboxValidationTests
{
    [Theory]
    [InlineData("VALID","ref","v","BDT","0","10.01",true)]
    [InlineData("VALIDATED","ref","v","BDT","0","10.01",true)]
    [InlineData("FAILED","ref","v","BDT","0","10.01",false)]
    [InlineData("VALID","other","v","BDT","0","10.01",false)]
    [InlineData("VALID","ref","different","BDT","0","10.01",false)]
    [InlineData("VALID","ref","v","USD","0","10.01",false)]
    [InlineData("VALID","ref","v","BDT","1","10.01",false)]
    [InlineData("VALID","ref","v","BDT","0","10.00",false)]
    public void ChecksProviderResponse(string status,string tran_id,string val_id,string currency,string risk_level,string amount,bool expected)
    {
        var data=JsonSerializer.SerializeToElement(new {status,tran_id,val_id,currency,risk_level,amount});
        Assert.Equal(expected,Sandbox.Matches(data,"ref","v",1001));
    }
}
