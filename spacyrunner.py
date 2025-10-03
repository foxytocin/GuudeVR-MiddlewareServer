import spacy
import sys
from spacytextblob.spacytextblob import SpacyTextBlob
from googletrans import Translator
import json

nlp = spacy.load('en_core_web_md')
#nlp = spacy.load('de_core_news_md')                # for SA in German: to be implemented

def text_sentimentanalysis(text):
    nlp.add_pipe("spacytextblob")
    doc = nlp(text)

    value = {
        "mood": doc._.blob.polarity,
        "perspective": doc._.blob.subjectivity,
        "sentiment_assessments": doc._.blob.sentiment_assessments.assessments,
    }
    
    return json.dumps(value)

    #return doc._.blob.sentiment_assessments       # returns a float value between -1 and 1, for example: -0.125
    # Different return values that could be used:
    # doc._.blob.polarity                            # Polarity: -0.125
    # doc._.blob.subjectivity                        # Subjectivity: 0.9
    # doc._.blob.sentiment_assessments.assessments   # Assessments


def text_sentimentanalysis_with_translation(text):
    translator = Translator()
    result = translator.translate(text, src='de', dest='en')

    nlp.add_pipe("spacytextblob")
    doc = nlp(result.text)

    value = {
        "mood": doc._.blob.polarity,
        "perspective": doc._.blob.subjectivity,
        "sentiment_assessments": doc._.blob.sentiment_assessments.assessments,
    }
    
    return json.dumps(value)


if __name__ == '__main__':
    # Retrieve the function name and string value from command line arguments
    string_value = sys.argv[1]
    function_name = sys.argv[2]

    # Call the appropriate function based on the provided name
    if function_name == 'text_sentimentanalysis':
        result = text_sentimentanalysis(string_value)
        print(result)
    elif function_name == 'text_sentimentanalysis_de':
        result = text_sentimentanalysis_with_translation(string_value)
        print(result)
    else:
        value = {
            "mood": 0.0,
            "perspective": 0.0,
            "sentiment_assessments": "",
        }
        
        print(json.dumps(value))