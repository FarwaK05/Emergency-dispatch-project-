import math
import time
import heapq
from typing import List, Dict, Tuple, Optional

# ---------------------------------------------------------
# 1. BINARY MAX-HEAP / PRIORITY QUEUE (Emergency Prioritization)
# ---------------------------------------------------------
class EmergencyPriorityQueue:
    """
    Custom Binary Max-Heap for prioritizing emergencies.
    Higher severity is popped first. Ties are broken by earlier ID/timestamp (FIFO).
    Time Complexity: Push O(log n), Pop O(log n), Peek O(1)
    Space Complexity: O(n)
    """
    def __init__(self):
        self.heap = []

    def _higher_priority(self, item_a: dict, item_b: dict) -> bool:
        # Compare by severity descending, then by id ascending (older first)
        if item_a["severity"] != item_b["severity"]:
            return item_a["severity"] > item_b["severity"]
        return item_a["id"] < item_b["id"]

    def push(self, emergency: dict):
        self.heap.append(emergency)
        self._sift_up(len(self.heap) - 1)

    def pop(self) -> Optional[dict]:
        if not self.heap:
            return None
        if len(self.heap) == 1:
            return self.heap.pop()
        top = self.heap[0]
        self.heap[0] = self.heap.pop()
        self._sift_down(0)
        return top

    def peek(self) -> Optional[dict]:
        return self.heap[0] if self.heap else None

    def get_ordered_list(self) -> List[dict]:
        # Returns a non-destructive sorted view of the heap
        temp = EmergencyPriorityQueue()
        for item in self.heap:
            temp.push(item)
        ordered = []
        while temp.heap:
            ordered.append(temp.pop())
        return ordered

    def _sift_up(self, idx: int):
        while idx > 0:
            parent = (idx - 1) // 2
            if self._higher_priority(self.heap[idx], self.heap[parent]):
                self.heap[idx], self.heap[parent] = self.heap[parent], self.heap[idx]
                idx = parent
            else:
                break

    def _sift_down(self, idx: int):
        n = len(self.heap)
        while True:
            best = idx
            left = 2 * idx + 1
            right = 2 * idx + 2

            if left < n and self._higher_priority(self.heap[left], self.heap[best]):
                best = left
            if right < n and self._higher_priority(self.heap[right], self.heap[best]):
                best = right

            if best != idx:
                self.heap[idx], self.heap[best] = self.heap[best], self.heap[idx]
                idx = best
            else:
                break


# ---------------------------------------------------------
# HELPER: Haversine Distance Heuristic (in meters)
# ---------------------------------------------------------
def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371000.0  # Earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)

    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    return 2.0 * R * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def _reconstruct_path(came_from: Dict[int, int], current: int, graph) -> List[List[float]]:
    path_coords = []
    while current in came_from:
        node = graph.nodes[current]
        path_coords.append([node["y"], node["x"]])
        current = came_from[current]
    start_node = graph.nodes[current]
    path_coords.append([start_node["y"], start_node["x"]])
    path_coords.reverse()
    return path_coords


# ---------------------------------------------------------
# 2. DIJKSTRA'S SHORTEST PATH ALGORITHM
# ---------------------------------------------------------
def dijkstra_shortest_path(graph, start_node: int, goal_node: int) -> dict:
    """
    Finds shortest road path using Dijkstra's Algorithm.
    Time Complexity: O((V + E) log V)
    Space Complexity: O(V)
    """
    t0 = time.perf_counter()
    pq = [(0.0, start_node)]
    distances = {start_node: 0.0}
    came_from = {}
    visited = set()

    while pq:
        curr_dist, u = heapq.heappop(pq)
        if u in visited:
            continue
        visited.add(u)

        if u == goal_node:
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            return {
                "distance_meters": round(curr_dist, 2),
                "path": _reconstruct_path(came_from, goal_node, graph),
                "time_ms": round(elapsed_ms, 4),
                "nodes_visited": len(visited)
            }

        for v, edge_dict in graph[u].items():
            # MultiDiGraph may have parallel edges; pick the shortest segment
            min_len = min(attr.get("length", 1.0) for attr in edge_dict.values())
            new_dist = curr_dist + min_len
            if new_dist < distances.get(v, float("inf")):
                distances[v] = new_dist
                came_from[v] = u
                heapq.heappush(pq, (new_dist, v))

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return {"distance_meters": float("inf"), "path": [], "time_ms": round(elapsed_ms, 4), "nodes_visited": len(visited)}


# ---------------------------------------------------------
# 3. A* SEARCH ALGORITHM (With Haversine Heuristic)
# ---------------------------------------------------------
def astar_shortest_path(graph, start_node: int, goal_node: int) -> dict:
    """
    Finds shortest road path using A* Search with admissible Haversine distance heuristic.
    Time Complexity: O((V + E) log V) worst-case, significantly fewer explored nodes in practice
    Space Complexity: O(V)
    """
    t0 = time.perf_counter()
    goal_lat = graph.nodes[goal_node]["y"]
    goal_lng = graph.nodes[goal_node]["x"]

    start_h = haversine_meters(graph.nodes[start_node]["y"], graph.nodes[start_node]["x"], goal_lat, goal_lng)
    pq = [(start_h, 0.0, start_node)]
    g_score = {start_node: 0.0}
    came_from = {}
    visited = set()

    while pq:
        f_curr, g_curr, u = heapq.heappop(pq)
        if u in visited:
            continue
        visited.add(u)

        if u == goal_node:
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            return {
                "distance_meters": round(g_curr, 2),
                "path": _reconstruct_path(came_from, goal_node, graph),
                "time_ms": round(elapsed_ms, 4),
                "nodes_visited": len(visited)
            }

        for v, edge_dict in graph[u].items():
            min_len = min(attr.get("length", 1.0) for attr in edge_dict.values())
            tentative_g = g_curr + min_len
            if tentative_g < g_score.get(v, float("inf")):
                g_score[v] = tentative_g
                came_from[v] = u
                v_lat = graph.nodes[v]["y"]
                v_lng = graph.nodes[v]["x"]
                h = haversine_meters(v_lat, v_lng, goal_lat, goal_lng)
                heapq.heappush(pq, (tentative_g + h, tentative_g, v))

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return {"distance_meters": float("inf"), "path": [], "time_ms": round(elapsed_ms, 4), "nodes_visited": len(visited)}


# ---------------------------------------------------------
# 4. GREEDY AMBULANCE ASSIGNMENT ALGORITHM
# ---------------------------------------------------------
def greedy_assign_ambulance(graph, road_net, available_ambulances: list, emergency) -> Optional[dict]:
    """
    Greedy Algorithm: Evaluates shortest road travel cost from every available ambulance
    to the emergency node and greedily selects the ambulance with minimum road distance.
    """
    if not available_ambulances:
        return None

    emergency_node = road_net.get_nearest_node(emergency.lat, emergency.lng)

    best_ambulance = None
    best_astar = None
    best_dijkstra = None
    min_distance = float("inf")

    for amb in available_ambulances:
        amb_node = road_net.get_nearest_node(amb.lat, amb.lng)
        astar_res = astar_shortest_path(graph, amb_node, emergency_node)

        if astar_res["distance_meters"] < min_distance:
            min_distance = astar_res["distance_meters"]
            best_ambulance = amb
            best_astar = astar_res
            # Also run Dijkstra on the winning pair for direct performance comparison
            best_dijkstra = dijkstra_shortest_path(graph, amb_node, emergency_node)

    if best_ambulance is None or min_distance == float("inf"):
        return None

    return {
        "ambulance": best_ambulance,
        "astar": best_astar,
        "dijkstra": best_dijkstra
    }