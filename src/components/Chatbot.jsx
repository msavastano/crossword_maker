import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { MessageCircle, X, Send, Key } from 'lucide-react';
import './Chatbot.css';

const Chatbot = ({ acrossClues, downClues }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [isKeySet, setIsKeySet] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSetKey = (e) => {
    e.preventDefault();
    if (apiKey.trim()) {
      setIsKeySet(true);
      setMessages([{ role: 'model', content: "Hi! I'm your crossword assistant. Ask me for hints or ideas based on your current clues!" }]);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !isKeySet) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey });
      
      // Construct context from current clues
      const acrossText = acrossClues.length > 0 ? acrossClues.map(c => `${c.number}. ${c.hint || '[No hint]'}`).join('\n') : 'None';
      const downText = downClues.length > 0 ? downClues.map(c => `${c.number}. ${c.hint || '[No hint]'}`).join('\n') : 'None';
      
      const systemPrompt = `You are a helpful crossword puzzle assistant. The user is currently building or solving a crossword.
Here are the current clues they have:

Across:
${acrossText}

Down:
${downText}

Be helpful, concise, and encourage them. Do not provide direct answers unless they ask for them. If they ask about a specific number, refer to the clues above.`;

      // Format previous messages for the model
      const history = messages.map(m => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

      // Add the new message to history
      history.push({ role: 'user', parts: [{ text: userMessage }] });

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: history,
        config: {
            systemInstruction: systemPrompt
        }
      });

      setMessages(prev => [...prev, { role: 'model', content: response.text }]);

    } catch (error) {
      console.error("Error calling Gemini API:", error);
      setMessages(prev => [...prev, { role: 'model', content: `Error: ${error.message}. Please check your API key and try again.` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button 
        className={`chatbot-fab ${isOpen ? 'hidden' : ''}`}
        onClick={() => setIsOpen(true)}
        aria-label="Open Chatbot"
      >
        <MessageCircle size={28} />
      </button>

      {/* Chat Window */}
      <div className={`chatbot-window glass-panel ${isOpen ? 'open' : ''}`}>
        <div className="chatbot-header">
          <h3>Crossword Helper</h3>
          <button className="close-btn" onClick={() => setIsOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="chatbot-body">
          {!isKeySet ? (
            <div className="api-key-setup">
              <Key size={48} className="key-icon" />
              <h4>Welcome!</h4>
              <p>Please enter your Gemini API key to start getting crossword help.</p>
              <form onSubmit={handleSetKey}>
                <input 
                  type="password" 
                  value={apiKey} 
                  onChange={(e) => setApiKey(e.target.value)} 
                  placeholder="Enter API Key"
                  className="input-premium"
                  required
                />
                <button type="submit" className="btn btn-primary">Start Chatting</button>
              </form>
            </div>
          ) : (
            <div className="chat-interface">
              <div className="messages-container">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`message ${msg.role}`}>
                    <div className="message-content">{msg.content}</div>
                  </div>
                ))}
                {isLoading && (
                  <div className="message model">
                    <div className="message-content loading-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              
              <form className="chat-input-form" onSubmit={handleSendMessage}>
                <input 
                  type="text" 
                  value={inputValue} 
                  onChange={(e) => setInputValue(e.target.value)} 
                  placeholder="Ask for a hint..."
                  className="input-premium"
                  disabled={isLoading}
                />
                <button type="submit" className="send-btn" disabled={!inputValue.trim() || isLoading}>
                  <Send size={20} />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Chatbot;
