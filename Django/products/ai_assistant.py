from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate


model = OllamaLLM(model="llama3.1:latest")

def ai_assistant(user_com):
    template = f"""
    Je veux que tu agisses comme un assistant expert en produits high-tech.
    L'utilisateur a écrit : {user_com}
    Propose-moi une liste de 5 noms de produits concrets (avec modèle précis) qui correspondent parfaitement à ce besoin.
    Ne donne que les noms de produits avec une description à côté de chaque produit.
    Je veux que le texte soit bien structuré sans etoiles avec des - a coté de chaque produit.
    """
    
    prompt = PromptTemplate(template=template, input_variables=["user_com"])
    chain = prompt | model
    response = chain.invoke({"user_com" : user_com})
    print(response)
    return response


def ai_assistant2(search):
    template = f"""
    Donne une description technique bien structurée sans étoiles de ce produit {search} de 3,4 lignes.
    """
    prompt = PromptTemplate(template=template, input_variables=["search"])
    chain = prompt | model
    response = chain.invoke({"search" : search})
    print(response)
    return response


