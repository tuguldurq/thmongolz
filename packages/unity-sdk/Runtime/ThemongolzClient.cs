using System;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace Themongolz
{
    public sealed class ThemongolzClient
    {
        private readonly HttpClient http;
        private readonly string baseUrl;
        private AuthSession session;

        public ThemongolzClient(string apiBaseUrl, AuthSession initialSession = null, HttpClient httpClient = null)
        {
            baseUrl = apiBaseUrl.TrimEnd('/');
            http = httpClient ?? new HttpClient();
            session = initialSession;
        }

        public AuthSession Session => session;

        public async Task<AuthSession> Login(string email, string password)
        {
            session = await Request<AuthSession>("/auth/login", HttpMethod.Post,
                new { email, password }, false);
            return session;
        }

        public Task<Lobby> CreateLobby(string gameId, string gameVersionId, string regionId, string visibility, int maxPlayers)
        {
            return Request<Lobby>("/lobbies", HttpMethod.Post,
                new { gameId, gameVersionId, regionId, visibility, maxPlayers });
        }

        public Task<Lobby> JoinLobby(string lobbyId, string inviteCode = null)
        {
            return Request<Lobby>($"/lobbies/{lobbyId}/members", HttpMethod.Post,
                inviteCode == null ? new { } : new { inviteCode });
        }

        public Task<Lobby> SetReady(string lobbyId, bool ready)
        {
            return Request<Lobby>($"/lobbies/{lobbyId}/members/me", HttpMethod.Patch,
                new { ready });
        }

        public Task<MatchmakingTicket> Enqueue(string lobbyId)
        {
            return Request<MatchmakingTicket>("/matchmaking/tickets", HttpMethod.Post,
                new { lobbyId }, true, Guid.NewGuid().ToString());
        }

        public Task<MatchmakingTicket> MatchmakingStatus(string ticketId)
        {
            return Request<MatchmakingTicket>($"/matchmaking/tickets/{ticketId}", HttpMethod.Get);
        }

        public Task<SessionCredentials> SessionCredentials(string sessionId)
        {
            return Request<SessionCredentials>($"/game-sessions/{sessionId}/credentials", HttpMethod.Post);
        }

        private async Task<T> Request<T>(
            string path,
            HttpMethod method,
            object body = null,
            bool authenticated = true,
            string idempotencyKey = null,
            bool retried = false)
        {
            using (var request = new HttpRequestMessage(method, baseUrl + path))
            {
                if (body != null)
                    request.Content = new StringContent(JsonConvert.SerializeObject(body), Encoding.UTF8, "application/json");
                if (authenticated)
                {
                    if (session == null) throw new InvalidOperationException("Login is required.");
                    request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", session.AccessToken);
                }
                if (idempotencyKey != null)
                    request.Headers.Add("Idempotency-Key", idempotencyKey);

                var response = await http.SendAsync(request);
                if ((int)response.StatusCode == 401 && authenticated && !retried && session?.RefreshToken != null)
                {
                    session = await Request<AuthSession>("/auth/refresh", HttpMethod.Post,
                        new { refreshToken = session.RefreshToken }, false);
                    return await Request<T>(path, method, body, authenticated, idempotencyKey, true);
                }
                var content = await response.Content.ReadAsStringAsync();
                if (!response.IsSuccessStatusCode)
                    throw new HttpRequestException($"The Mongolz request failed ({(int)response.StatusCode}): {content}");
                return JsonConvert.DeserializeObject<T>(content);
            }
        }
    }
}
