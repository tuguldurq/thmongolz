using System.Threading.Tasks;
using UnityEngine;
using Themongolz;

public sealed class MongolzBootstrap : MonoBehaviour
{
    [SerializeField] private string apiBaseUrl = "http://localhost:3000/api/v1";
    [SerializeField] private string gameId;
    [SerializeField] private string gameVersionId;
    [SerializeField] private string regionId = "sea-sin-1";

    public async Task JoinPrivateLobby(string email, string password, string inviteCode)
    {
        var client = new ThemongolzClient(apiBaseUrl);
        await client.Login(email, password);
        var lobby = await client.CreateLobby(gameId, gameVersionId, regionId, "PRIVATE", 2);
        if (!string.IsNullOrEmpty(inviteCode))
            await client.JoinLobby(lobby.Id, inviteCode);
        await client.SetReady(lobby.Id, true);
        Debug.Log($"Mongolz lobby ready: {lobby.Id}");
    }
}
