from conftest import make_token


def test_signing_up_twice_keeps_the_same_workspace(member):
    again = member.post("/api/saas/signup", json={"company_name": "Autre nom"}).json()["tenant"]
    assert (again["id"], again["name"]) == (str(member.tenant_id), "Atelier Test")


def test_two_companies_can_share_a_name(new_member):
    first, second = new_member("Café Été"), new_member("Café Été")
    assert first.tenant_id != second.tenant_id
    slug = first.get("/api/saas/me").json()["tenants"][0]["slug"]
    assert slug.startswith("cafe-ete-")


def test_the_account_page(member, model, pdf):
    instance = member.new_instance()["id"]
    member.upload(instance, pdf)
    me = member.get("/api/saas/me").json()
    assert me["user_id"] == str(member.user_id)
    assert me["tenants"][0]["plan"] == "free"
    assert me["subscription"] is None
    assert me["usage"] == {"instances": 1, "documents": 1}


def test_the_activity_log_names_people_and_keys(client, member, model, pdf):
    member.headers = {
        "Authorization": f"Bearer {make_token(member.user_id, email='alex@example.com')}"
    }
    instance = member.new_instance()["id"]
    key = member.post(
        f"/api/instances/{instance}/api-keys", json={"key_name": "ERP", "scopes": ["write"]}
    ).json()["key_secret"]
    url = f"/api/instances/{instance}/upload"
    client.post(url, headers={"X-API-Key": key}, files={"file": ("a.pdf", pdf)})
    activities = member.get(f"/api/instances/{instance}/activities").json()["activities"]
    assert [a["actor"] for a in reversed(activities)] == [
        "alex@example.com",
        f"Clé API {key[:12]}…",
        None,  # The worker.
    ]
