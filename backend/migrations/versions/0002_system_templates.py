"""system categories and templates

Shared by every workspace, read-only. They belong to the tenant 0000…, which has no member.

Revision ID: 0002
Revises: 0001
"""

import uuid

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

SYSTEM = uuid.UUID(int=0)

CATEGORIES = [
    ("Facturation", "Factures et reçus de fournisseurs", "Receipt", "#0d9488"),
    ("Achats", "Bons de commande et de livraison", "ShoppingCart", "#4f46e5"),
    ("Contrats", "Contrats et ententes", "FileText", "#b45309"),
    ("Ressources humaines", "Documents du personnel", "Users", "#be185d"),
    ("Autres", "Tout le reste", "Folder", "#64748b"),
]

LINE_ITEMS = [
    ("Description", "text", "Article ou service facturé"),
    ("Quantité", "number", "Nombre d'unités"),
    ("Prix unitaire", "currency", "Prix d'une unité"),
    ("Montant", "currency", "Total de la ligne"),
]

# (name, description, category, icon, tags, fields as (name, type, required, description))
TEMPLATES = [
    (
        "Facture fournisseur",
        "Facture avec taxes canadiennes et tableau des articles",
        "Facturation",
        "Receipt",
        ["facture", "comptabilité"],
        [
            ("Fournisseur", "text", True, "Nom de l'entreprise qui facture"),
            ("Numéro de facture", "text", True, "Numéro attribué par le fournisseur"),
            ("Date de facture", "date", True, "Date d'émission"),
            ("Date d'échéance", "date", True, "Date limite de paiement"),
            ("Numéro de commande", "text", False, "Bon de commande du client"),
            ("Sous-total", "currency", False, "Montant avant taxes"),
            ("TPS", "currency", False, "Taxe fédérale (TPS ou GST)"),
            ("TVQ", "currency", False, "Taxe du Québec (TVQ ou QST)"),
            ("Total à payer", "currency", True, "Montant taxes comprises"),
        ],
    ),
    (
        "Reçu de dépense",
        "Reçu de caisse ou de restaurant",
        "Facturation",
        "CreditCard",
        ["reçu", "dépense"],
        [
            ("Commerçant", "text", True, "Nom du commerce"),
            ("Date", "date", True, "Date de l'achat"),
            ("Mode de paiement", "text", False, "Carte, comptant ou autre"),
            ("Sous-total", "currency", False, "Montant avant taxes"),
            ("TPS", "currency", False, "Taxe fédérale (TPS ou GST)"),
            ("TVQ", "currency", False, "Taxe du Québec (TVQ ou QST)"),
            ("Total", "currency", True, "Montant payé"),
        ],
    ),
    (
        "Bon de commande",
        "Commande envoyée à un fournisseur",
        "Achats",
        "ShoppingCart",
        ["achat"],
        [
            ("Fournisseur", "text", True, "Entreprise à qui la commande est envoyée"),
            ("Numéro de commande", "text", True, "Numéro du bon de commande"),
            ("Date de commande", "date", True, "Date d'émission"),
            ("Date de livraison", "date", False, "Date de livraison demandée"),
            ("Total", "currency", False, "Montant de la commande"),
        ],
    ),
]


def upgrade() -> None:
    connection = op.get_bind()
    tables = sa.MetaData()
    tables.reflect(connection)

    def insert(table: str, **values) -> int:
        statement = tables.tables[table].insert().values(tenant_id=_tenant(connection), **values)
        return connection.execute(statement).inserted_primary_key[0]

    categories = {
        name: insert(
            "template_categories",
            name=name,
            description=description,
            icon_name=icon,
            color=color,
            is_system=True,
            active=True,
            order_index=index,
        )
        for index, (name, description, icon, color) in enumerate(CATEGORIES)
    }
    for name, description, category, icon, tags, fields in TEMPLATES:
        template_id = insert(
            "document_templates",
            name=name,
            description=description,
            category_id=categories[category],
            icon_name=icon,
            status="active",
            tags=tags,
        )
        for index, (field, kind, required, help_text) in enumerate(fields):
            insert(
                "template_fields",
                template_id=template_id,
                name=field,
                type=kind,
                required=required,
                description=help_text,
                order_index=index,
            )
        for index, (column, kind, help_text) in enumerate(LINE_ITEMS):
            insert(
                "template_table_fields",
                template_id=template_id,
                name=column,
                type=kind,
                required=False,
                width=260 if column == "Description" else 120,
                description=help_text,
                order_index=index,
            )


def _tenant(connection: sa.Connection) -> uuid.UUID | str:
    # Reflection reads SQLite's UUID column as text.
    return SYSTEM.hex if connection.dialect.name == "sqlite" else SYSTEM


def downgrade() -> None:
    # On Postgres, stops with a foreign key error while a workspace still has templates in
    # these categories: its data is worth more than this undo.
    connection = op.get_bind()
    for name in ("document_templates", "template_categories"):
        table = sa.table(name, sa.column("tenant_id", sa.Uuid()))
        connection.execute(table.delete().where(table.c.tenant_id == SYSTEM))
