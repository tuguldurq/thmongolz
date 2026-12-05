using System;
using System.Collections.Concurrent;
using System.IO;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace Themongolz
{
    public sealed class ThemongolzRealtimeClient : IDisposable
    {
        private ClientWebSocket socket;
        private readonly ConcurrentQueue<RealtimeEnvelope> events = new ConcurrentQueue<RealtimeEnvelope>();
        private readonly CancellationTokenSource cancellation = new CancellationTokenSource();

        public async Task Connect(string wsBaseUrl, string accessToken)
        {
            var separator = wsBaseUrl.Contains("?") ? "&" : "?";
            var uri = new Uri($"{wsBaseUrl.TrimEnd('/')}/realtime{separator}token={Uri.EscapeDataString(accessToken)}");
            var connected = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            _ = MaintainConnection(uri, connected);
            await connected.Task;
        }

        private async Task MaintainConnection(Uri uri, TaskCompletionSource<bool> connected)
        {
            while (!cancellation.IsCancellationRequested)
            {
                socket?.Dispose();
                socket = new ClientWebSocket();
                try
                {
                    await socket.ConnectAsync(uri, cancellation.Token);
                    connected.TrySetResult(true);
                    await Receive();
                }
                catch (OperationCanceledException)
                {
                    return;
                }
                catch
                {
                    if (cancellation.IsCancellationRequested)
                    {
                        connected.TrySetCanceled();
                        return;
                    }
                    if (!connected.Task.IsCompleted) continue;
                }
                await Task.Delay(TimeSpan.FromSeconds(2), cancellation.Token);
            }
        }

        public async Task Subscribe(string sessionId)
        {
            await Send("session.subscribe", new { sessionId });
        }

        public async Task Publish(string sessionId, string type, object data)
        {
            await Send("session.event", new { sessionId, type, data });
        }

        public bool TryDrainEvent(out RealtimeEnvelope value)
        {
            return events.TryDequeue(out value);
        }

        public void Dispose()
        {
            cancellation.Cancel();
            socket?.Dispose();
        }

        private async Task Send(string eventName, object data)
        {
            var payload = Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(new { @event = eventName, data }));
            await socket.SendAsync(new ArraySegment<byte>(payload), WebSocketMessageType.Text, true, cancellation.Token);
        }

        private async Task Receive()
        {
            var buffer = new byte[16384];
            while (!cancellation.IsCancellationRequested && socket.State == WebSocketState.Open)
            {
                using var message = new MemoryStream();
                WebSocketReceiveResult result;
                do
                {
                    result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), cancellation.Token);
                    if (result.MessageType == WebSocketMessageType.Close) return;
                    message.Write(buffer, 0, result.Count);
                    if (message.Length > 16384)
                        throw new InvalidOperationException("Realtime event exceeded 16 KB.");
                } while (!result.EndOfMessage);
                var json = Encoding.UTF8.GetString(message.ToArray());
                var envelope = JsonConvert.DeserializeObject<RealtimeEnvelope>(json);
                if (envelope?.Type != null) events.Enqueue(envelope);
            }
        }
    }
}
