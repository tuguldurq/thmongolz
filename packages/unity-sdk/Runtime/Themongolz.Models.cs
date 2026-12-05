using System;
using Newtonsoft.Json;

namespace Themongolz
{
    [Serializable]
    public sealed class AuthSession
    {
        [JsonProperty("accessToken")] public string AccessToken;
        [JsonProperty("refreshToken")] public string RefreshToken;
        [JsonProperty("expiresIn")] public int ExpiresIn;
        [JsonProperty("tokenType")] public string TokenType;
    }

    [Serializable]
    public sealed class Lobby
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("gameId")] public string GameId;
        [JsonProperty("gameVersionId")] public string GameVersionId;
        [JsonProperty("visibility")] public string Visibility;
        [JsonProperty("status")] public string Status;
        [JsonProperty("regionId")] public string RegionId;
        [JsonProperty("maxPlayers")] public int MaxPlayers;
        [JsonProperty("inviteCode")] public string InviteCode;
    }

    [Serializable]
    public sealed class MatchmakingTicket
    {
        [JsonProperty("ticketId")] public string TicketId;
        [JsonProperty("lobbyId")] public string LobbyId;
        [JsonProperty("status")] public string Status;
        [JsonProperty("expiresAt")] public DateTime ExpiresAt;
        [JsonProperty("sessionId")] public string SessionId;
    }

    [Serializable]
    public sealed class SessionCredentials
    {
        [JsonProperty("sessionId")] public string SessionId;
        [JsonProperty("matchId")] public string MatchId;
        [JsonProperty("token")] public string Token;
        [JsonProperty("expiresIn")] public int ExpiresIn;
        [JsonProperty("endpoint")] public string Endpoint;
    }

    [Serializable]
    public sealed class RealtimeEnvelope
    {
        [JsonProperty("specVersion")] public int SpecVersion;
        [JsonProperty("type")] public string Type;
        [JsonProperty("id")] public string Id;
        [JsonProperty("occurredAt")] public DateTime OccurredAt;
        [JsonProperty("sequence")] public long Sequence;
        [JsonProperty("sessionId")] public string SessionId;
        [JsonProperty("accountId")] public string AccountId;
        [JsonProperty("data")] public object Data;
    }
}
