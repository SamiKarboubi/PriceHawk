"""Repair product names corrupted by an old scraper bug.

`" ".join(title)` inserted a space between every character, turning
"RTX 4070" into "R T X   4 0 7 0" (an original space becomes three spaces).
The transformation is reversible, which this migration does in place.
"""

import re

from django.db import migrations

SPACED = re.compile(r"(?:\S {1,3})+\S")


def repair(name):
    if len(name) < 9 or not SPACED.fullmatch(name):
        return name
    return " ".join(word.replace(" ", "") for word in name.split("   "))


def repair_names(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    for product in Product.objects.only("id", "name").iterator():
        fixed = repair(product.name)
        if fixed != product.name:
            Product.objects.filter(pk=product.pk).update(name=fixed[:150])


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0010_rename_favori_favorite_and_more"),
    ]

    operations = [
        migrations.RunPython(repair_names, migrations.RunPython.noop),
    ]
