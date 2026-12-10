import os
import math
import osmnx as ox
import networkx as nx

GRAPH_PATH = "data/islamabad_sectors.graphml"

# Coordinates covering Islamabad Sectors F-6, F-7, G-6, G-7
NORTH, SOUTH, EAST, WEST = 33.7380, 33.6980, 73.1020, 73.0420


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _build_dummy_road_graph() -> nx.MultiDiGraph:
    """
    Builds a fast simulated road network grid (1,008 intersections) over Islamabad coordinates.
    """
    G = nx.MultiDiGraph(crs="epsg:4326")
    rows, cols = 28, 36
    lat_step = (NORTH - SOUTH) / (rows - 1)
    lng_step = (EAST - WEST) / (cols - 1)

    node_grid = {}
    node_id = 100000
    for r in range(rows):
        for c in range(cols):
            lat = round(SOUTH + r * lat_step, 6)
            lng = round(WEST + c * lng_step, 6)
            G.add_node(node_id, y=lat, x=lng)
            node_grid[(r, c)] = node_id
            node_id += 1

    for r in range(rows):
        for c in range(cols):
            u = node_grid[(r, c)]
            u_lat, u_lng = G.nodes[u]["y"], G.nodes[u]["x"]
            neighbors = []
            if r + 1 < rows:
                neighbors.append(node_grid[(r + 1, c)])
            if c + 1 < cols:
                neighbors.append(node_grid[(r, c + 1)])
            if (r in (7, 14, 21)) and (c + 1 < cols) and (r + 1 < rows):
                neighbors.append(node_grid[(r + 1, c + 1)])

            for v in neighbors:
                v_lat, v_lng = G.nodes[v]["y"], G.nodes[v]["x"]
                dist = round(_haversine_m(u_lat, u_lng, v_lat, v_lng), 2)
                G.add_edge(u, v, key=0, length=dist)
                G.add_edge(v, u, key=0, length=dist)

    return G


class RoadNetwork:
    def __init__(self):
        self.graph = None

    def load_graph(self):
        if self.graph is not None:
            return self.graph

        os.makedirs("data", exist_ok=True)
        if os.path.exists(GRAPH_PATH):
            print("Loading cached road network...")
            self.graph = ox.load_graphml(GRAPH_PATH)
        else:
            print("Building simulated Islamabad sector road graph...")
            self.graph = _build_dummy_road_graph()
            ox.save_graphml(self.graph, GRAPH_PATH)
            print(f"Saved road graph: {len(self.graph.nodes)} intersections, {len(self.graph.edges)} road segments.")

        return self.graph

    def get_nearest_node(self, lat: float, lng: float) -> int:
        G = self.load_graph()
        return ox.distance.nearest_nodes(G, X=lng, Y=lat)

    def get_node_coords(self, node_id: int) -> tuple[float, float]:
        G = self.load_graph()
        node = G.nodes[node_id]
        return (node["y"], node["x"])


road_network = RoadNetwork()