import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0009_delete_homeproduct_product_home"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # English naming for the favorites model.
        migrations.RenameModel(old_name="Favori", new_name="Favorite"),
        migrations.RenameField(model_name="favorite", old_name="date_add", new_name="created_at"),
        migrations.AlterModelOptions(name="favorite", options={"ordering": ["-created_at"]}),
        migrations.AlterField(
            model_name="favorite",
            name="product",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="favorites",
                to="products.product",
            ),
        ),
        migrations.AlterField(
            model_name="favorite",
            name="user",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="favorites",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        # Store URLs can be much longer than the default 200 characters.
        migrations.AlterField(
            model_name="product",
            name="img",
            field=models.URLField(max_length=1000),
        ),
        migrations.AlterField(
            model_name="product",
            name="url",
            field=models.URLField(blank=True, max_length=1000),
        ),
        migrations.AlterField(
            model_name="product",
            name="search",
            field=models.CharField(help_text="Normalized query that produced this offer.", max_length=150),
        ),
        migrations.AlterField(
            model_name="product",
            name="home",
            field=models.BooleanField(default=False, help_text="Scraped for the best sellers section."),
        ),
        migrations.AddIndex(
            model_name="product",
            index=models.Index(fields=["search", "date"], name="product_search_date_idx"),
        ),
        migrations.AddIndex(
            model_name="product",
            index=models.Index(fields=["name", "site"], name="product_name_site_idx"),
        ),
    ]
